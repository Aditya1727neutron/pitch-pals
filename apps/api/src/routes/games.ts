import { Router } from 'express';
import crypto from 'crypto';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { AuthedRequest, requireAuth } from '../middleware/auth.js';
import {
  calculateReliabilityScore,
  computeMatchPercentage,
  haversineKm,
  safeJsonParse,
  skillRank,
  SPORT_POSITIONS,
} from '../lib/geo.js';
import { getDeadlineDate, getLocalDateStr } from '../lib/date.js';
import { emitNotification, getIO } from '../socket.js';

const router = Router();

function serializeGameSummary(
  game: any,
  viewer: { id: string; lat: number; lng: number; sportsJson: string; reliabilityScore: number }
) {
  const viewerSports = safeJsonParse<Array<{ sport: string; level: string; position: string }>>(
    viewer.sportsJson,
    []
  );
  const distanceKm = haversineKm(viewer.lat, viewer.lng, game.venue.lat, game.venue.lng);
  const joinedParticipants = (game.participants || []).filter((p: any) => p.status === 'JOINED');
  const waitlistParticipants = (game.participants || []).filter((p: any) => p.status === 'WAITLIST');
  const myParticipant = (game.participants || []).find((p: any) => p.userId === viewer.id) || null;
  const matchPct = computeMatchPercentage({
    userSports: viewerSports,
    targetSport: game.sport,
    skillMin: game.skillMin,
    skillMax: game.skillMax,
    distanceKm,
    reliabilityScore: game.host?.reliabilityScore ?? 90,
  });

  return {
    id: game.id,
    hostId: game.hostId,
    host: game.host
      ? {
          id: game.host.id,
          name: game.host.name,
          avatarColor: game.host.avatarColor,
          reliabilityScore: game.host.reliabilityScore,
          college: game.host.college,
        }
      : undefined,
    venueId: game.venueId,
    venue: {
      id: game.venue.id,
      name: game.venue.name,
      area: game.venue.area,
      address: game.venue.address,
      lat: game.venue.lat,
      lng: game.venue.lng,
      rating: game.venue.rating,
    },
    sport: game.sport,
    title: game.title,
    date: game.date,
    startTime: game.startTime,
    endTime: game.endTime,
    playersNeeded: game.playersNeeded,
    joinedCount: joinedParticipants.length,
    waitlistCount: waitlistParticipants.length,
    spotsLeft: Math.max(0, game.playersNeeded - joinedParticipants.length),
    skillMin: game.skillMin,
    skillMax: game.skillMax,
    visibility: game.visibility,
    collegeFilter: game.collegeFilter,
    costPerHead: game.costPerHead,
    totalCost: game.totalCost,
    status: game.status,
    squadDeadline: game.squadDeadline,
    recurringWeekly: game.recurringWeekly,
    positions: safeJsonParse<string[]>(game.positionsJson, []),
    notes: game.notes,
    distanceKm,
    matchPct,
    isJoined: myParticipant?.status === 'JOINED',
    isWaitlisted: myParticipant?.status === 'WAITLIST',
    myParticipant,
    conversationId: game.conversation?.id || null,
    createdAt: game.createdAt,
  };
}

router.get('/dashboard', requireAuth, async (req: AuthedRequest, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.userId } });
  if (!user) return res.status(404).json({ error: 'User not found' });

  const todayStr = getLocalDateStr(0);

  const [allUpcoming, squadInvites, recentNotifications, recentTransactions] = await Promise.all([
    prisma.game.findMany({
      where: {
        date: { gte: todayStr },
        status: { in: ['OPEN', 'FILLING', 'SQUAD_FULL', 'VENUE_CONFIRMED'] },
      },
      include: {
        venue: true,
        host: { select: { id: true, name: true, avatarColor: true, reliabilityScore: true, college: true } },
        participants: {
          include: {
            user: { select: { id: true, name: true, avatarColor: true, reliabilityScore: true, college: true } },
          },
        },
        conversation: { select: { id: true } },
      },
      orderBy: [{ date: 'asc' }, { startTime: 'asc' }],
    }),
    prisma.squadMember.findMany({
      where: { userId: user.id, status: 'INVITED' },
      include: {
        squad: {
          include: {
            captain: { select: { id: true, name: true, avatarColor: true } },
            _count: { select: { members: true } },
          },
        },
      },
    }),
    prisma.notification.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' },
      take: 5,
    }),
    prisma.transaction.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' },
      take: 4,
    }),
  ]);

  const serialized = allUpcoming.map((g) => serializeGameSummary(g, user));
  const myGames = serialized.filter((g) => g.isJoined);
  const nextGame = myGames[0] || null;
  const recommendedGames = serialized
    .filter((g) => !g.isJoined && g.spotsLeft > 0 && ['OPEN', 'FILLING'].includes(g.status))
    .sort((a, b) => b.matchPct - a.matchPct)
    .slice(0, 6);

  return res.json({
    nextGame,
    recommendedGames,
    myUpcomingCount: myGames.length,
    squadInvites: squadInvites.map((inv) => ({
      id: inv.id,
      squadId: inv.squad.id,
      squadName: inv.squad.name,
      sport: inv.squad.sport,
      crest: inv.squad.crest,
      captainName: inv.squad.captain.name,
      memberCount: inv.squad._count.members,
      position: inv.position,
    })),
    recentNotifications,
    recentTransactions,
  });
});

router.get('/', requireAuth, async (req: AuthedRequest, res) => {
  const viewer = await prisma.user.findUnique({ where: { id: req.userId } });
  if (!viewer) return res.status(404).json({ error: 'User not found' });

  const vLat = req.query.lat ? Number(req.query.lat) : viewer.lat;
  const vLng = req.query.lng ? Number(req.query.lng) : viewer.lng;
  const sport = req.query.sport as string | undefined;
  const skill = req.query.skill as string | undefined;
  const dateFilter = req.query.date as string | undefined; // today | tomorrow | week | all
  const maxDistance = req.query.maxDistance ? Number(req.query.maxDistance) : 30;
  const maxCost = req.query.maxCost ? Number(req.query.maxCost) : undefined;
  const spotsLeftOnly = req.query.spotsLeft === 'true';
  const collegeOnly = req.query.collegeOnly === 'true';
  const scope = (req.query.scope as string | undefined) || 'upcoming';
  const sort = (req.query.sort as string | undefined) || 'soonest';
  const search = (req.query.search as string | undefined)?.toLowerCase().trim();

  const todayStr = getLocalDateStr(0);
  const tomorrowStr = getLocalDateStr(1);

  const games = await prisma.game.findMany({
    where:
      scope === 'mine'
        ? {
            participants: { some: { userId: viewer.id, status: { in: ['JOINED', 'WAITLIST'] } } },
          }
        : scope === 'all'
          ? {}
          : {
              status: { in: ['OPEN', 'FILLING', 'SQUAD_FULL', 'VENUE_CONFIRMED'] },
              date: { gte: todayStr },
            },
    include: {
      venue: true,
      host: { select: { id: true, name: true, avatarColor: true, reliabilityScore: true, college: true } },
      participants: {
        include: {
          user: { select: { id: true, name: true, avatarColor: true, reliabilityScore: true, college: true } },
        },
      },
      conversation: { select: { id: true } },
    },
    orderBy: [{ date: 'asc' }, { startTime: 'asc' }],
  });

  const viewerOverride = { ...viewer, lat: vLat, lng: vLng };

  let mapped = games
    .map((g) => serializeGameSummary(g, viewerOverride))
    .filter((g) => {
      if (maxDistance && g.distanceKm > maxDistance) return false;
      if (sport && sport !== 'All' && g.sport !== sport) return false;
      if (skill && skill !== 'All') {
        const targetRank = skillRank(skill);
        if (targetRank < skillRank(g.skillMin) || targetRank > skillRank(g.skillMax)) return false;
      }
      if (dateFilter === 'today' && g.date !== todayStr) return false;
      if (dateFilter === 'tomorrow' && g.date !== tomorrowStr) return false;
      if (maxCost && g.costPerHead > maxCost) return false;
      if (spotsLeftOnly && g.spotsLeft <= 0) return false;
      if (collegeOnly && viewer.college) {
        if (
          g.visibility !== 'COLLEGE_ONLY' &&
          g.host?.college !== viewer.college &&
          g.collegeFilter !== viewer.college
        ) {
          return false;
        }
      }
      if (search) {
        const hay = `${g.title} ${g.sport} ${g.venue.name} ${g.venue.area} ${g.host?.name || ''}`.toLowerCase();
        if (!hay.includes(search)) return false;
      }
      return true;
    });

  if (sort === 'nearest') {
    mapped.sort((a, b) => a.distanceKm - b.distanceKm);
  } else if (sort === 'match') {
    mapped.sort((a, b) => b.matchPct - a.matchPct);
  } else {
    mapped.sort((a, b) => `${a.date} ${a.startTime}`.localeCompare(`${b.date} ${b.startTime}`));
  }

  return res.json({ games: mapped });
});

router.get('/:id', requireAuth, async (req: AuthedRequest, res) => {
  const viewer = await prisma.user.findUnique({ where: { id: req.userId } });
  if (!viewer) return res.status(404).json({ error: 'User not found' });

  const game = await prisma.game.findUnique({
    where: { id: String(req.params.id) },
    include: {
      venue: true,
      host: {
        select: {
          id: true,
          name: true,
          avatarColor: true,
          reliabilityScore: true,
          college: true,
          campusVerified: true,
        },
      },
      participants: {
        include: {
          user: {
            select: {
              id: true,
              name: true,
              avatarColor: true,
              reliabilityScore: true,
              college: true,
              campusVerified: true,
              sportsJson: true,
              badgesJson: true,
            },
          },
        },
        orderBy: { joinedAt: 'asc' },
      },
      conversation: { select: { id: true } },
      ratings: {
        where: { fromUserId: viewer.id },
        select: { toUserId: true },
      },
    },
  });

  if (!game) return res.status(404).json({ error: 'Game not found' });

  const summary = serializeGameSummary(game, viewer);
  const joinedRoster = game.participants
    .filter((p) => p.status === 'JOINED')
    .map((p) => ({
      id: p.id,
      userId: p.userId,
      name: p.user.name,
      avatarColor: p.user.avatarColor,
      reliabilityScore: p.user.reliabilityScore,
      college: p.user.college,
      campusVerified: p.user.campusVerified,
      position: p.position,
      paymentStatus: p.paymentStatus,
      joinedAt: p.joinedAt,
      sports: safeJsonParse<Array<{ sport: string; level: string }>>(p.user.sportsJson, []),
    }));

  const waitlistRoster = game.participants
    .filter((p) => p.status === 'WAITLIST')
    .map((p) => ({
      id: p.id,
      userId: p.userId,
      name: p.user.name,
      avatarColor: p.user.avatarColor,
      reliabilityScore: p.user.reliabilityScore,
      position: p.position,
      joinedAt: p.joinedAt,
    }));

  const canRate =
    game.status === 'PLAYED' &&
    joinedRoster.some((p) => p.userId === viewer.id);

  return res.json({
    game: summary,
    joinedRoster,
    waitlistRoster,
    canRate,
    alreadyRatedUserIds: game.ratings.map((r) => r.toUserId),
  });
});

router.get('/:id/ics', requireAuth, async (req: AuthedRequest, res) => {
  const game = await prisma.game.findUnique({
    where: { id: String(req.params.id) },
    include: { venue: true },
  });
  if (!game) return res.status(404).json({ error: 'Game not found' });

  const compactDate = game.date.replace(/-/g, '');
  const startCompact = game.startTime.replace(':', '') + '00';
  const endCompact = game.endTime.replace(':', '') + '00';
  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Pitch Pals//Game Event//EN',
    'BEGIN:VEVENT',
    `UID:${game.id}@pitchpals.app`,
    `DTSTAMP:${compactDate}T${startCompact}`,
    `DTSTART:${compactDate}T${startCompact}`,
    `DTEND:${compactDate}T${endCompact}`,
    `SUMMARY:${game.title} (${game.sport})`,
    `LOCATION:${game.venue.name}, ${game.venue.address}`,
    `DESCRIPTION:Pitch Pals game · ₹${game.costPerHead}/player · Skill: ${game.skillMin}-${game.skillMax}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="pitch-pals-${game.id}.ics"`);
  return res.send(ics);
});

const createGameSchema = z.object({
  sport: z.string().min(2),
  title: z.string().trim().min(3, 'Give your game a short title').max(80),
  venueId: z.string().min(2),
  slotId: z.string().optional(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  startTime: z.string().regex(/^\d{2}:\d{2}$/),
  endTime: z.string().regex(/^\d{2}:\d{2}$/),
  playersNeeded: z.number().int().min(2).max(22),
  skillMin: z.enum(['Beginner', 'Intermediate', 'Advanced', 'Competitive']).default('Beginner'),
  skillMax: z.enum(['Beginner', 'Intermediate', 'Advanced', 'Competitive']).default('Competitive'),
  visibility: z.enum(['PUBLIC', 'COLLEGE_ONLY', 'INVITE_ONLY']).default('PUBLIC'),
  recurringWeekly: z.boolean().default(false),
  hostPosition: z.string().optional(),
  positions: z.array(z.string()).optional(),
  notes: z.string().max(400).optional(),
});

router.post('/', requireAuth, async (req: AuthedRequest, res) => {
  const parsed = createGameSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid game details' });
  }
  const data = parsed.data;
  const host = await prisma.user.findUnique({ where: { id: req.userId } });
  const venue = await prisma.venue.findUnique({ where: { id: data.venueId } });
  if (!host || !venue) {
    return res.status(404).json({ error: 'Host or venue not found' });
  }

  let totalCost = venue.pricePerHour;
  const hour = Number(data.startTime.split(':')[0]);
  if (hour >= 18 && hour <= 21) totalCost = venue.peakPricePerHour;
  if (data.slotId) {
    const slot = await prisma.venueSlot.findUnique({ where: { id: data.slotId } });
    if (slot && slot.venueId === venue.id && !slot.isBlocked && !slot.bookingId) {
      totalCost = Math.round(totalCost * (1 - slot.discountPct / 100));
    }
  }

  const costPerHead = Math.ceil(totalCost / data.playersNeeded);
  if (host.walletBalance < costPerHead) {
    return res.status(400).json({
      error: `Insufficient wallet balance for your ₹${costPerHead} share hold. Top up in Wallet first.`,
    });
  }

  const defaultPositions = SPORT_POSITIONS[data.sport] || ['Flex'];
  const positionsList =
    data.positions && data.positions.length > 0
      ? data.positions
      : Array.from({ length: data.playersNeeded }, (_, i) => defaultPositions[i % defaultPositions.length]);

  const squadDeadline = getDeadlineDate(data.date, data.startTime);

  const game = await prisma.game.create({
    data: {
      hostId: host.id,
      venueId: venue.id,
      sport: data.sport,
      title: data.title,
      date: data.date,
      startTime: data.startTime,
      endTime: data.endTime,
      playersNeeded: data.playersNeeded,
      skillMin: data.skillMin,
      skillMax: data.skillMax,
      visibility: data.visibility,
      collegeFilter: data.visibility === 'COLLEGE_ONLY' ? host.college : null,
      costPerHead,
      totalCost,
      status: 'OPEN',
      squadDeadline,
      recurringWeekly: data.recurringWeekly,
      positionsJson: JSON.stringify(positionsList),
      notes: data.notes || null,
    },
    include: {
      venue: true,
      host: { select: { id: true, name: true, avatarColor: true, reliabilityScore: true, college: true } },
    },
  });

  await prisma.$transaction([
    prisma.gameParticipant.create({
      data: {
        gameId: game.id,
        userId: host.id,
        position: data.hostPosition || positionsList[0] || 'Flex',
        status: 'JOINED',
        paymentStatus: 'HELD',
      },
    }),
    prisma.user.update({
      where: { id: host.id },
      data: { walletBalance: { decrement: costPerHead } },
    }),
    prisma.transaction.create({
      data: {
        userId: host.id,
        type: 'HOLD',
        amount: costPerHead,
        description: `Held share for ${game.title} (${venue.name})`,
        gameId: game.id,
      },
    }),
    prisma.conversation.create({
      data: {
        type: 'GAME',
        title: `${game.title} · ${venue.area}`,
        gameId: game.id,
        participants: {
          create: [{ userId: host.id }],
        },
      },
    }),
  ]);

  // Auto-fill suggestions: top matched nearby players
  const candidates = await prisma.user.findMany({
    where: { role: 'PLAYER', id: { not: host.id } },
  });

  const suggestedPlayers = candidates
    .map((p) => {
      const sports = safeJsonParse<Array<{ sport: string; level: string; position: string }>>(p.sportsJson, []);
      const dist = haversineKm(venue.lat, venue.lng, p.lat, p.lng);
      const matchPct = computeMatchPercentage({
        userSports: sports,
        targetSport: game.sport,
        skillMin: game.skillMin,
        skillMax: game.skillMax,
        distanceKm: dist,
        reliabilityScore: p.reliabilityScore,
      });
      const matched = sports.find((s) => s.sport === game.sport);
      return {
        id: p.id,
        name: p.name,
        avatarColor: p.avatarColor,
        college: p.college,
        area: p.area,
        reliabilityScore: p.reliabilityScore,
        distanceKm: dist,
        matchPct,
        sportMeta: matched || sports[0] || { sport: game.sport, level: 'Intermediate', position: 'Flex' },
        reason: `${matched ? `${matched.level} ${matched.position}` : 'Multi-sport player'} · ${dist} km from turf · ${p.reliabilityScore}% reliable`,
      };
    })
    .filter((p) => p.distanceKm <= 15)
    .sort((a, b) => b.matchPct - a.matchPct)
    .slice(0, 6);

  return res.status(201).json({
    game: {
      ...game,
      joinedCount: 1,
      spotsLeft: game.playersNeeded - 1,
    },
    suggestedPlayers,
  });
});

router.post('/:id/invite', requireAuth, async (req: AuthedRequest, res) => {
  const userIds: string[] = Array.isArray(req.body?.userIds) ? req.body.userIds : [];
  if (userIds.length === 0) {
    return res.status(400).json({ error: 'Select at least one player to invite' });
  }
  const game = await prisma.game.findUnique({
    where: { id: String(req.params.id) },
    include: { venue: true },
  });
  const sender = await prisma.user.findUnique({ where: { id: req.userId } });
  if (!game || !sender) return res.status(404).json({ error: 'Game not found' });

  await Promise.all(
    userIds.map((uid) =>
      emitNotification({
        userId: uid,
        type: 'GAME_INVITE',
        title: `${sender.name} invited you to ${game.title}`,
        body: `${game.sport} at ${game.venue.name} · ${game.date} ${game.startTime} · ₹${game.costPerHead}/player`,
        link: `/app/games/${game.id}`,
      })
    )
  );

  return res.json({ invitedCount: userIds.length });
});

router.post('/:id/join', requireAuth, async (req: AuthedRequest, res) => {
  const game = await prisma.game.findUnique({
    where: { id: String(req.params.id) },
    include: {
      venue: true,
      participants: true,
      conversation: true,
    },
  });
  const user = await prisma.user.findUnique({ where: { id: req.userId } });
  if (!game || !user) return res.status(404).json({ error: 'Game not found' });

  if (['PLAYED', 'CANCELLED'].includes(game.status)) {
    return res.status(400).json({ error: `This game is already ${game.status.toLowerCase()}` });
  }

  const existing = game.participants.find((p) => p.userId === user.id);
  if (existing && existing.status === 'JOINED') {
    return res.status(400).json({ error: 'You are already in this squad' });
  }
  if (existing && existing.status === 'WAITLIST') {
    return res.status(400).json({ error: 'You are already on the waitlist' });
  }

  const joined = game.participants.filter((p) => p.status === 'JOINED');
  const position = String(req.body?.position || 'Flex');

  if (joined.length >= game.playersNeeded) {
    await prisma.gameParticipant.upsert({
      where: { gameId_userId: { gameId: game.id, userId: user.id } },
      create: { gameId: game.id, userId: user.id, position, status: 'WAITLIST', paymentStatus: 'HELD' },
      update: { position, status: 'WAITLIST' },
    });
    return res.json({ status: 'WAITLIST', message: 'Squad is full — added you to the waitlist.' });
  }

  if (user.walletBalance < game.costPerHead) {
    return res.status(400).json({
      error: `Need ₹${game.costPerHead} in your wallet to hold your spot (balance: ₹${user.walletBalance}). Top up in Wallet.`,
    });
  }

  await prisma.$transaction([
    prisma.gameParticipant.upsert({
      where: { gameId_userId: { gameId: game.id, userId: user.id } },
      create: { gameId: game.id, userId: user.id, position, status: 'JOINED', paymentStatus: 'HELD' },
      update: { position, status: 'JOINED', paymentStatus: 'HELD', joinedAt: new Date() },
    }),
    prisma.user.update({
      where: { id: user.id },
      data: { walletBalance: { decrement: game.costPerHead } },
    }),
    prisma.transaction.create({
      data: {
        userId: user.id,
        type: 'HOLD',
        amount: game.costPerHead,
        description: `Held share for ${game.title} (${game.venue.name})`,
        gameId: game.id,
      },
    }),
  ]);

  if (game.conversation) {
    await prisma.conversationParticipant.upsert({
      where: {
        conversationId_userId: { conversationId: game.conversation.id, userId: user.id },
      },
      create: { conversationId: game.conversation.id, userId: user.id },
      update: {},
    });
  }

  const newJoinedCount = joined.length + 1;
  let newStatus = newJoinedCount >= 2 ? 'FILLING' : 'OPEN';

  if (newJoinedCount >= game.playersNeeded) {
    newStatus = 'VENUE_CONFIRMED';
    const commissionAmount = Math.round(game.totalCost * 0.12);
    const bookingCode = `PP-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

    await prisma.$transaction([
      prisma.game.update({
        where: { id: game.id },
        data: { status: 'VENUE_CONFIRMED' },
      }),
      prisma.gameParticipant.updateMany({
        where: { gameId: game.id, status: 'JOINED' },
        data: { paymentStatus: 'CHARGED' },
      }),
      prisma.booking.create({
        data: {
          venueId: game.venueId,
          userId: game.hostId,
          gameId: game.id,
          date: game.date,
          startTime: game.startTime,
          endTime: game.endTime,
          headcount: newJoinedCount,
          totalAmount: game.totalCost,
          commissionAmount,
          status: 'CONFIRMED',
          paymentMethod: 'WALLET',
          bookingCode,
        },
      }),
    ]);

    // Link venue slot if matching available slot exists
    const matchingSlot = await prisma.venueSlot.findFirst({
      where: {
        venueId: game.venueId,
        date: game.date,
        startTime: game.startTime,
        bookingId: null,
        isBlocked: false,
      },
    });
    if (matchingSlot) {
      const latestBooking = await prisma.booking.findFirst({
        where: { gameId: game.id },
        orderBy: { createdAt: 'desc' },
      });
      if (latestBooking) {
        await prisma.venueSlot.update({
          where: { id: matchingSlot.id },
          data: { bookingId: latestBooking.id },
        });
      }
    }

    const allJoined = await prisma.gameParticipant.findMany({
      where: { gameId: game.id, status: 'JOINED' },
    });
    await Promise.all([
      ...allJoined.map((p) =>
        emitNotification({
          userId: p.userId,
          type: 'VENUE_CONFIRMED',
          title: `Squad full! ${game.title} confirmed`,
          body: `${game.venue.name} is locked for ${game.date} at ${game.startTime}. Booking ${bookingCode}.`,
          link: `/app/games/${game.id}`,
        })
      ),
      emitNotification({
        userId: game.venue.ownerId,
        type: 'NEW_BOOKING',
        title: `Squad confirmed at ${game.venue.name}`,
        body: `${game.title} (${newJoinedCount} players) locked ${game.date} ${game.startTime}.`,
        link: '/venue',
      }),
    ]);
  } else {
    await prisma.game.update({
      where: { id: game.id },
      data: { status: newStatus },
    });
    if (game.hostId !== user.id) {
      await emitNotification({
        userId: game.hostId,
        type: 'PLAYER_JOINED',
        title: `${user.name} joined ${game.title}`,
        body: `${newJoinedCount}/${game.playersNeeded} spots filled (${position}).`,
        link: `/app/games/${game.id}`,
      });
    }
  }

  getIO()?.emit('game:updated', { gameId: game.id, status: newStatus, joinedCount: newJoinedCount });
  return res.json({ status: 'JOINED', gameStatus: newStatus, joinedCount: newJoinedCount });
});

router.post('/:id/leave', requireAuth, async (req: AuthedRequest, res) => {
  const game = await prisma.game.findUnique({
    where: { id: String(req.params.id) },
    include: { venue: true, participants: { orderBy: { joinedAt: 'asc' } }, conversation: true },
  });
  if (!game) return res.status(404).json({ error: 'Game not found' });
  if (['PLAYED', 'CANCELLED'].includes(game.status)) {
    return res.status(400).json({ error: 'Cannot leave a finished or cancelled game' });
  }

  const mine = game.participants.find((p) => p.userId === req.userId);
  if (!mine || mine.status === 'LEFT') {
    return res.status(400).json({ error: 'You are not in this game' });
  }

  const wasJoined = mine.status === 'JOINED';
  const shouldRefund = wasJoined && ['HELD', 'CHARGED'].includes(mine.paymentStatus);

  await prisma.gameParticipant.update({
    where: { id: mine.id },
    data: { status: 'LEFT', paymentStatus: shouldRefund ? 'REFUNDED' : mine.paymentStatus },
  });

  if (shouldRefund) {
    await prisma.$transaction([
      prisma.user.update({
        where: { id: req.userId! },
        data: { walletBalance: { increment: game.costPerHead } },
      }),
      prisma.transaction.create({
        data: {
          userId: req.userId!,
          type: 'REFUND',
          amount: game.costPerHead,
          description: `Refund after leaving ${game.title}`,
          gameId: game.id,
        },
      }),
    ]);
  }

  // Promote waitlist player if spot opened
  let promoted = false;
  if (wasJoined) {
    const nextWaitlist = game.participants.find((p) => p.status === 'WAITLIST');
    if (nextWaitlist) {
      const wlUser = await prisma.user.findUnique({ where: { id: nextWaitlist.userId } });
      if (wlUser && wlUser.walletBalance >= game.costPerHead) {
        await prisma.$transaction([
          prisma.gameParticipant.update({
            where: { id: nextWaitlist.id },
            data: { status: 'JOINED', paymentStatus: 'HELD' },
          }),
          prisma.user.update({
            where: { id: wlUser.id },
            data: { walletBalance: { decrement: game.costPerHead } },
          }),
          prisma.transaction.create({
            data: {
              userId: wlUser.id,
              type: 'HOLD',
              amount: game.costPerHead,
              description: `Promoted from waitlist for ${game.title}`,
              gameId: game.id,
            },
          }),
        ]);
        if (game.conversation) {
          await prisma.conversationParticipant.upsert({
            where: { conversationId_userId: { conversationId: game.conversation.id, userId: wlUser.id } },
            create: { conversationId: game.conversation.id, userId: wlUser.id },
            update: {},
          });
        }
        await emitNotification({
          userId: wlUser.id,
          type: 'WAITLIST_PROMOTED',
          title: `Spot opened! You're in ${game.title}`,
          body: `You moved off the waitlist for ${game.venue.name} on ${game.date}.`,
          link: `/app/games/${game.id}`,
        });
        promoted = true;
      }
    }
  }

  const remainingJoined = await prisma.gameParticipant.count({
    where: { gameId: game.id, status: 'JOINED' },
  });
  let newStatus = game.status;
  if (!promoted && remainingJoined < game.playersNeeded) {
    newStatus = remainingJoined <= 1 ? 'OPEN' : 'FILLING';
    await prisma.game.update({ where: { id: game.id }, data: { status: newStatus } });
  }

  getIO()?.emit('game:updated', { gameId: game.id, status: newStatus, joinedCount: remainingJoined });
  return res.json({ ok: true, refunded: shouldRefund ? game.costPerHead : 0, status: newStatus });
});

router.post('/:id/miss-deadline', requireAuth, async (req: AuthedRequest, res) => {
  const game = await prisma.game.findUnique({
    where: { id: String(req.params.id) },
    include: { venue: true, participants: { where: { status: 'JOINED' } } },
  });
  if (!game) return res.status(404).json({ error: 'Game not found' });
  if (['PLAYED', 'CANCELLED'].includes(game.status)) {
    return res.status(400).json({ error: `Game is already ${game.status.toLowerCase()}` });
  }

  await prisma.game.update({
    where: { id: game.id },
    data: { status: 'CANCELLED', squadDeadline: new Date(Date.now() - 60_000) },
  });

  // Auto-refund all held/charged participants
  let refundedCount = 0;
  for (const p of game.participants) {
    if (p.paymentStatus === 'HELD' || p.paymentStatus === 'CHARGED') {
      await prisma.$transaction([
        prisma.gameParticipant.update({
          where: { id: p.id },
          data: { paymentStatus: 'REFUNDED' },
        }),
        prisma.user.update({
          where: { id: p.userId },
          data: { walletBalance: { increment: game.costPerHead } },
        }),
        prisma.transaction.create({
          data: {
            userId: p.userId,
            type: 'REFUND',
            amount: game.costPerHead,
            description: `Auto-refund: squad deadline missed for ${game.title}`,
            gameId: game.id,
          },
        }),
      ]);
      refundedCount++;
    }
    await emitNotification({
      userId: p.userId,
      type: 'GAME_CANCELLED',
      title: `${game.title} auto-cancelled & refunded`,
      body: `Squad didn't fill by the deadline. ₹${game.costPerHead} returned to your wallet.`,
      link: `/app/games/${game.id}`,
    });
  }

  getIO()?.emit('game:updated', { gameId: game.id, status: 'CANCELLED' });
  return res.json({ status: 'CANCELLED', refundedCount });
});

router.post('/:id/mark-played', requireAuth, async (req: AuthedRequest, res) => {
  const game = await prisma.game.findUnique({
    where: { id: String(req.params.id) },
    include: { venue: true, participants: { where: { status: 'JOINED' }, include: { user: true } } },
  });
  if (!game) return res.status(404).json({ error: 'Game not found' });
  if (game.status === 'CANCELLED') {
    return res.status(400).json({ error: 'Cancelled game cannot be marked played' });
  }

  if (game.status !== 'PLAYED') {
    await prisma.$transaction([
      prisma.game.update({ where: { id: game.id }, data: { status: 'PLAYED' } }),
      prisma.gameParticipant.updateMany({
        where: { gameId: game.id, status: 'JOINED' },
        data: { paymentStatus: 'CHARGED' },
      }),
    ]);

    for (const p of game.participants) {
      const nextGamesPlayed = p.user.gamesPlayed + 1;
      const badges = safeJsonParse<string[]>(p.user.badgesJson, []);
      if (nextGamesPlayed >= 1 && !badges.includes('First Game')) badges.push('First Game');
      if (nextGamesPlayed >= 10 && !badges.includes('10 Games')) badges.push('10 Games');

      await prisma.user.update({
        where: { id: p.userId },
        data: {
          gamesPlayed: nextGamesPlayed,
          badgesJson: JSON.stringify(badges),
        },
      });

      await emitNotification({
        userId: p.userId,
        type: 'RATE_TEAMMATES',
        title: `Rate your squad from ${game.title}`,
        body: `Confirm who showed up on time to update reliability scores and unlock badges.`,
        link: `/app/games/${game.id}`,
      });
    }
  }

  getIO()?.emit('game:updated', { gameId: game.id, status: 'PLAYED' });
  return res.json({ status: 'PLAYED' });
});

const rateSchema = z.object({
  ratings: z
    .array(
      z.object({
        toUserId: z.string(),
        skillScore: z.number().int().min(1).max(5),
        onTime: z.boolean(),
        noShow: z.boolean().optional().default(false),
        comment: z.string().max(200).optional(),
      })
    )
    .min(1),
});

router.post('/:id/rate', requireAuth, async (req: AuthedRequest, res) => {
  const parsed = rateSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid ratings payload' });
  }

  const game = await prisma.game.findUnique({ where: { id: String(req.params.id) } });
  if (!game) return res.status(404).json({ error: 'Game not found' });
  if (game.status !== 'PLAYED') {
    return res.status(400).json({ error: 'You can rate teammates once the game is marked played' });
  }

  const updatedPlayers: Array<{ userId: string; reliabilityScore: number; badges: string[] }> = [];

  for (const r of parsed.data.ratings) {
    if (r.toUserId === req.userId) continue;
    const existing = await prisma.rating.findUnique({
      where: {
        gameId_fromUserId_toUserId: {
          gameId: game.id,
          fromUserId: req.userId!,
          toUserId: r.toUserId,
        },
      },
    });
    if (existing) continue;

    await prisma.rating.create({
      data: {
        gameId: game.id,
        fromUserId: req.userId!,
        toUserId: r.toUserId,
        skillScore: r.skillScore,
        onTime: r.noShow ? false : r.onTime,
        comment: r.comment || null,
      },
    });

    const target = await prisma.user.findUnique({ where: { id: r.toUserId } });
    if (!target) continue;

    const totalRatings = target.totalRatings + 1;
    const ratingSum = target.ratingSum + r.skillScore;
    const onTimeCount = target.onTimeCount + (!r.noShow && r.onTime ? 1 : 0);
    const noShowCount = target.noShowCount + (r.noShow ? 1 : 0);
    const gamesPlayed = Math.max(1, target.gamesPlayed);

    const newScore = calculateReliabilityScore({
      gamesPlayed,
      onTimeCount,
      totalRatings,
      ratingSum,
      noShowCount,
    });

    const badges = safeJsonParse<string[]>(target.badgesJson, []);
    if (onTimeCount >= 3 && noShowCount === 0 && !badges.includes('Always On Time')) {
      badges.push('Always On Time');
    }

    await prisma.user.update({
      where: { id: target.id },
      data: {
        totalRatings,
        ratingSum,
        onTimeCount,
        noShowCount,
        reliabilityScore: newScore,
        badgesJson: JSON.stringify(badges),
      },
    });

    updatedPlayers.push({ userId: target.id, reliabilityScore: newScore, badges });
  }

  return res.json({ ok: true, updatedPlayers });
});

router.post('/:id/report', requireAuth, async (req: AuthedRequest, res) => {
  const reason = String(req.body?.reason || '').trim();
  if (reason.length < 3) {
    return res.status(400).json({ error: 'Please describe the issue (at least 3 characters)' });
  }
  const game = await prisma.game.findUnique({ where: { id: String(req.params.id) } });
  if (!game) return res.status(404).json({ error: 'Game not found' });

  await emitNotification({
    userId: req.userId!,
    type: 'REPORT_RECEIVED',
    title: `Issue report logged for ${game.title}`,
    body: `Our safety team noted: "${reason.slice(0, 120)}". Thank you for keeping Pitch Pals reliable.`,
    link: `/app/games/${game.id}`,
  });

  return res.json({ ok: true });
});

export default router;

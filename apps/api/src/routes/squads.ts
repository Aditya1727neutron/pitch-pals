import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { AuthedRequest, requireAuth } from '../middleware/auth.js';
import { computeMatchPercentage, haversineKm, safeJsonParse, skillRank } from '../lib/geo.js';
import { emitNotification } from '../socket.js';

const router = Router();

router.get('/', requireAuth, async (req: AuthedRequest, res) => {
  const squads = await prisma.squad.findMany({
    include: {
      captain: { select: { id: true, name: true, avatarColor: true, reliabilityScore: true } },
      members: {
        include: {
          user: { select: { id: true, name: true, avatarColor: true, reliabilityScore: true, college: true } },
        },
      },
      conversation: { select: { id: true } },
    },
    orderBy: { points: 'desc' },
  });

  const mySquads = squads.filter((s) =>
    s.members.some((m) => m.userId === req.userId && m.status === 'ACTIVE')
  );
  const myInvites = squads.filter((s) =>
    s.members.some((m) => m.userId === req.userId && m.status === 'INVITED')
  );
  const discoverSquads = squads.filter(
    (s) => !s.members.some((m) => m.userId === req.userId)
  );

  const mapSquad = (s: any) => ({
    id: s.id,
    name: s.name,
    sport: s.sport,
    crest: s.crest,
    captainId: s.captainId,
    captain: s.captain,
    college: s.college,
    recurringSlot: s.recurringSlot,
    points: s.points,
    description: s.description,
    conversationId: s.conversation?.id || null,
    activeMembers: s.members.filter((m: any) => m.status === 'ACTIVE'),
    invitedMembers: s.members.filter((m: any) => m.status === 'INVITED'),
    createdAt: s.createdAt,
  });

  return res.json({
    mySquads: mySquads.map(mapSquad),
    myInvites: myInvites.map(mapSquad),
    discoverSquads: discoverSquads.map(mapSquad),
  });
});

const createSquadSchema = z.object({
  name: z.string().trim().min(2, 'Squad name required').max(60),
  sport: z.string().min(2),
  crest: z.string().default('shield'),
  college: z.string().max(100).optional(),
  recurringSlot: z.string().max(80).optional(),
  description: z.string().max(280).optional(),
});

router.post('/', requireAuth, async (req: AuthedRequest, res) => {
  const parsed = createSquadSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid squad data' });
  }
  const d = parsed.data;
  const user = await prisma.user.findUnique({ where: { id: req.userId } });
  if (!user) return res.status(404).json({ error: 'User not found' });

  const squad = await prisma.squad.create({
    data: {
      name: d.name,
      sport: d.sport,
      crest: d.crest,
      captainId: user.id,
      college: d.college || user.college || null,
      recurringSlot: d.recurringSlot || 'Saturdays · 7:00 PM',
      description: d.description || 'Built on Pitch Pals.',
      members: {
        create: [{ userId: user.id, role: 'CAPTAIN', position: 'Captain', status: 'ACTIVE' }],
      },
      conversation: {
        create: {
          type: 'SQUAD',
          title: `${d.name} · Squad Chat`,
          participants: { create: [{ userId: user.id }] },
        },
      },
    },
    include: {
      conversation: { select: { id: true } },
    },
  });

  const badges = safeJsonParse<string[]>(user.badgesJson, []);
  if (!badges.includes('Squad Captain')) {
    badges.push('Squad Captain');
    await prisma.user.update({ where: { id: user.id }, data: { badgesJson: JSON.stringify(badges) } });
  }

  return res.status(201).json({ squad });
});

router.get('/:id', requireAuth, async (req: AuthedRequest, res) => {
  const squadId = String(req.params.id);
  const squad = await prisma.squad.findUnique({
    where: { id: squadId },
    include: {
      captain: { select: { id: true, name: true, avatarColor: true, reliabilityScore: true } },
      members: {
        include: {
          user: {
            select: {
              id: true,
              name: true,
              avatarColor: true,
              reliabilityScore: true,
              college: true,
              area: true,
              sportsJson: true,
            },
          },
        },
        orderBy: { joinedAt: 'asc' },
      },
      bookings: {
        include: { venue: { select: { id: true, name: true, area: true } } },
        orderBy: { date: 'desc' },
        take: 10,
      },
      conversation: { select: { id: true } },
    },
  });
  if (!squad) return res.status(404).json({ error: 'Squad not found' });

  const memberIds = squad.members.filter((m) => m.status === 'ACTIVE').map((m) => m.userId);
  const games = await prisma.game.findMany({
    where: {
      sport: squad.sport,
      hostId: { in: memberIds },
    },
    include: { venue: { select: { id: true, name: true, area: true } }, _count: { select: { participants: true } } },
    orderBy: { date: 'desc' },
    take: 6,
  });

  return res.json({
    squad: {
      ...squad,
      conversationId: squad.conversation?.id || null,
      members: squad.members.map((m) => ({
        ...m,
        user: {
          ...m.user,
          sports: safeJsonParse(m.user.sportsJson, []),
        },
      })),
    },
    games,
  });
});

router.get('/:id/suggestions', requireAuth, async (req: AuthedRequest, res) => {
  const squad = await prisma.squad.findUnique({
    where: { id: String(req.params.id) },
    include: { members: true, captain: true },
  });
  if (!squad) return res.status(404).json({ error: 'Squad not found' });

  const existingIds = new Set(squad.members.map((m) => m.userId));
  const candidates = await prisma.user.findMany({
    where: {
      role: 'PLAYER',
      id: { notIn: Array.from(existingIds) as string[] },
    },
  });

  const captainAvail = safeJsonParse<{ weekdays?: boolean; weekends?: boolean; slots?: string[] }>(
    squad.captain.availabilityJson,
    {}
  );

  const ranked = candidates
    .map((p) => {
      const sports = safeJsonParse<Array<{ sport: string; level: string; position: string }>>(p.sportsJson, []);
      const avail = safeJsonParse<{ weekdays?: boolean; weekends?: boolean; slots?: string[] }>(
        p.availabilityJson,
        {}
      );
      const dist = haversineKm(squad.captain.lat, squad.captain.lng, p.lat, p.lng);
      const sportMatch = sports.find((s) => s.sport === squad.sport);
      let score = computeMatchPercentage({
        userSports: sports,
        targetSport: squad.sport,
        skillMin: 'Beginner',
        skillMax: 'Competitive',
        distanceKm: dist,
        reliabilityScore: p.reliabilityScore,
      });

      const overlap =
        (captainAvail.weekends && avail.weekends) || (captainAvail.weekdays && avail.weekdays);
      if (overlap) score = Math.min(99, score + 3);

      const levelPos = sportMatch
        ? `${sportMatch.level} ${sportMatch.position}`
        : `${sports[0]?.level || 'Intermediate'} player`;
      const reason = `${levelPos}, ${dist} km away, ${p.reliabilityScore}% reliable${overlap ? ', schedule matches' : ''}`;

      return {
        id: p.id,
        name: p.name,
        avatarColor: p.avatarColor,
        college: p.college,
        area: p.area,
        reliabilityScore: p.reliabilityScore,
        distanceKm: dist,
        matchPct: score,
        hasSport: Boolean(sportMatch),
        recommendedPosition: sportMatch?.position || 'Flex',
        skillRank: sportMatch ? skillRank(sportMatch.level) : 0,
        reason,
      };
    })
    .filter((p) => p.hasSport)
    .sort((a, b) => b.matchPct - a.matchPct)
    .slice(0, 8);

  return res.json({ suggestions: ranked });
});

router.post('/:id/invite', requireAuth, async (req: AuthedRequest, res) => {
  const squad = await prisma.squad.findUnique({ where: { id: String(req.params.id) } });
  const sender = await prisma.user.findUnique({ where: { id: req.userId } });
  if (!squad || !sender) return res.status(404).json({ error: 'Squad not found' });

  const targetUserId = String(req.body?.userId || '');
  const position = String(req.body?.position || 'Flex');
  const mode = req.body?.mode === 'ADD' ? 'ADD' : 'INVITE';
  if (!targetUserId) return res.status(400).json({ error: 'userId required' });

  const statusVal = mode === 'ADD' ? 'ACTIVE' : 'INVITED';
  await prisma.squadMember.upsert({
    where: { squadId_userId: { squadId: squad.id, userId: targetUserId } },
    create: { squadId: squad.id, userId: targetUserId, position, role: 'MEMBER', status: statusVal },
    update: { position, status: statusVal },
  });

  if (mode === 'ADD') {
    const conv = await prisma.conversation.findUnique({ where: { squadId: squad.id } });
    if (conv) {
      await prisma.conversationParticipant.upsert({
        where: { conversationId_userId: { conversationId: conv.id, userId: targetUserId } },
        create: { conversationId: conv.id, userId: targetUserId },
        update: {},
      });
    }
  }

  await emitNotification({
    userId: targetUserId,
    type: mode === 'ADD' ? 'SQUAD_ADDED' : 'SQUAD_INVITE',
    title: mode === 'ADD' ? `Added to ${squad.name}` : `Squad invite: ${squad.name}`,
    body: `${sender.name} ${mode === 'ADD' ? 'added you to' : 'invited you to join'} ${squad.name} (${squad.sport}) as ${position}.`,
    link: `/app/squads`,
  });

  return res.json({ ok: true, status: statusVal });
});

router.post('/:id/respond', requireAuth, async (req: AuthedRequest, res) => {
  const accept = Boolean(req.body?.accept);
  const membership = await prisma.squadMember.findUnique({
    where: { squadId_userId: { squadId: String(req.params.id), userId: req.userId! } },
    include: { squad: { include: { conversation: true } } },
  });
  if (!membership) return res.status(404).json({ error: 'Squad invite not found' });

  if (accept) {
    await prisma.squadMember.update({
      where: { id: membership.id },
      data: { status: 'ACTIVE' },
    });
    if (membership.squad.conversation) {
      await prisma.conversationParticipant.upsert({
        where: {
          conversationId_userId: {
            conversationId: membership.squad.conversation.id,
            userId: req.userId!,
          },
        },
        create: { conversationId: membership.squad.conversation.id, userId: req.userId! },
        update: {},
      });
    }
    return res.json({ status: 'ACTIVE' });
  } else {
    await prisma.squadMember.delete({ where: { id: membership.id } });
    return res.json({ status: 'DECLINED' });
  }
});

export default router;

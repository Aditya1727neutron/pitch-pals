import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { AuthedRequest, requireAuth } from '../middleware/auth.js';
import { serializePublicPlayer, serializeUser } from '../lib/serializers.js';
import { getOnlineUserIds } from '../socket.js';
import { safeJsonParse, skillRank } from '../lib/geo.js';

const router = Router();

router.get('/', requireAuth, async (req: AuthedRequest, res) => {
  const viewer = await prisma.user.findUnique({ where: { id: req.userId } });
  if (!viewer) return res.status(404).json({ error: 'Viewer not found' });

  const vLat = req.query.lat ? Number(req.query.lat) : viewer.lat;
  const vLng = req.query.lng ? Number(req.query.lng) : viewer.lng;
  const sport = req.query.sport as string | undefined;
  const skill = req.query.skill as string | undefined;
  const position = req.query.position as string | undefined;
  const maxDistance = req.query.maxDistance ? Number(req.query.maxDistance) : 25;
  const minReliability = req.query.minReliability ? Number(req.query.minReliability) : 0;
  const onlineOnly = req.query.onlineOnly === 'true';
  const search = (req.query.search as string | undefined)?.toLowerCase().trim();

  const onlineSet = new Set(getOnlineUserIds());
  const players = await prisma.user.findMany({
    where: {
      role: 'PLAYER',
      id: { not: viewer.id },
      reliabilityScore: { gte: minReliability },
    },
    orderBy: { reliabilityScore: 'desc' },
  });

  const mapped = players
    .map((p) => {
      // Demo users often appear online to make discovery lively, plus true socket presence
      const simOnline = onlineSet.has(p.id) || (p.isDemo && p.showOnline && p.reliabilityScore >= 88);
      return serializePublicPlayer(p, vLat, vLng, simOnline);
    })
    .filter((p) => {
      if (maxDistance && p.distanceKm !== null && p.distanceKm > maxDistance) return false;
      if (onlineOnly && !p.isOnline) return false;
      if (sport && sport !== 'All') {
        const hasSport = p.sports.some((s) => s.sport === sport);
        if (!hasSport) return false;
      }
      if (skill && skill !== 'All') {
        const hasSkill = p.sports.some(
          (s) => (!sport || sport === 'All' || s.sport === sport) && skillRank(s.level) >= skillRank(skill)
        );
        if (!hasSkill) return false;
      }
      if (position && position !== 'All') {
        const hasPos = p.sports.some((s) => s.position.toLowerCase().includes(position.toLowerCase()));
        if (!hasPos) return false;
      }
      if (search) {
        const hay = `${p.name} ${p.college || ''} ${p.area} ${p.sports.map((s) => s.sport).join(' ')}`.toLowerCase();
        if (!hay.includes(search)) return false;
      }
      return true;
    });

  mapped.sort((a, b) => (a.distanceKm ?? 99) - (b.distanceKm ?? 99));

  return res.json({ players: mapped });
});

router.get('/:id', requireAuth, async (req: AuthedRequest, res) => {
  const playerId = String(req.params.id);
  const viewer = await prisma.user.findUnique({ where: { id: req.userId } });
  const target = await prisma.user.findUnique({
    where: { id: playerId },
    include: {
      ratingsReceived: {
        include: {
          fromUser: { select: { id: true, name: true, avatarColor: true } },
          game: { select: { id: true, title: true, sport: true, date: true } },
        },
        orderBy: { createdAt: 'desc' },
        take: 10,
      },
      gameParticipations: {
        where: { status: 'JOINED' },
        include: {
          game: {
            include: { venue: { select: { name: true, area: true } } },
          },
        },
        orderBy: { joinedAt: 'desc' },
        take: 6,
      },
    },
  });

  if (!target) {
    return res.status(404).json({ error: 'Player not found' });
  }

  const isSelf = target.id === req.userId;
  const serialized = isSelf
    ? serializeUser(target)
    : serializePublicPlayer(target, viewer?.lat, viewer?.lng, getOnlineUserIds().includes(target.id));

  return res.json({
    player: serialized,
    ratings: target.ratingsReceived,
    recentGames: target.gameParticipations.map((gp) => ({
      id: gp.game.id,
      title: gp.game.title,
      sport: gp.game.sport,
      date: gp.game.date,
      status: gp.game.status,
      venueName: gp.game.venue.name,
      area: gp.game.venue.area,
      position: gp.position,
    })),
    sportsMeta: safeJsonParse(target.sportsJson, []),
  });
});

export default router;

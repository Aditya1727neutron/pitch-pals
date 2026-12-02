import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { AuthedRequest, requireAuth } from '../middleware/auth.js';
import { haversineKm, safeJsonParse } from '../lib/geo.js';
import { serializePublicPlayer, serializeVenue } from '../lib/serializers.js';
import { getLocalDateStr } from '../lib/date.js';
import { getOnlineUserIds } from '../socket.js';

const router = Router();

router.get('/', requireAuth, async (req: AuthedRequest, res) => {
  const viewer = await prisma.user.findUnique({ where: { id: req.userId } });
  if (!viewer) return res.status(404).json({ error: 'User not found' });

  const vLat = req.query.lat ? Number(req.query.lat) : viewer.lat;
  const vLng = req.query.lng ? Number(req.query.lng) : viewer.lng;
  const maxDistance = req.query.maxDistance ? Number(req.query.maxDistance) : 15;
  const todayStr = getLocalDateStr(0);

  const [games, players, venues] = await Promise.all([
    prisma.game.findMany({
      where: {
        date: { gte: todayStr },
        status: { in: ['OPEN', 'FILLING', 'SQUAD_FULL', 'VENUE_CONFIRMED'] },
      },
      include: {
        venue: true,
        participants: { where: { status: 'JOINED' }, select: { id: true } },
      },
    }),
    prisma.user.findMany({
      where: { role: 'PLAYER', id: { not: viewer.id }, shareLocation: true },
    }),
    prisma.venue.findMany(),
  ]);

  const onlineSet = new Set(getOnlineUserIds());

  const nearbyGames = games
    .map((g) => ({
      id: g.id,
      title: g.title,
      sport: g.sport,
      date: g.date,
      startTime: g.startTime,
      status: g.status,
      costPerHead: g.costPerHead,
      joinedCount: g.participants.length,
      playersNeeded: g.playersNeeded,
      venueName: g.venue.name,
      lat: g.venue.lat,
      lng: g.venue.lng,
      distanceKm: haversineKm(vLat, vLng, g.venue.lat, g.venue.lng),
    }))
    .filter((g) => g.distanceKm <= maxDistance);

  const nearbyPlayers = players
    .map((p) =>
      serializePublicPlayer(
        p,
        vLat,
        vLng,
        onlineSet.has(p.id) || (p.isDemo && p.showOnline && p.reliabilityScore >= 88)
      )
    )
    .filter((p) => p.distanceKm !== null && p.distanceKm <= maxDistance);

  const nearbyVenues = venues
    .map((v) => ({
      ...serializeVenue(v, vLat, vLng),
      sports: safeJsonParse<string[]>(v.sportsJson, []),
    }))
    .filter((v) => v.distanceKm !== null && v.distanceKm <= maxDistance);

  return res.json({
    center: { lat: vLat, lng: vLng },
    games: nearbyGames,
    players: nearbyPlayers,
    venues: nearbyVenues,
  });
});

export default router;

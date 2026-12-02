import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { getCityConfig } from '../config/city.js';
import { SPORTS_LIST, SPORT_POSITIONS, SKILL_LEVELS } from '../lib/geo.js';

const router = Router();

router.get('/config', (_req, res) => {
  const city = getCityConfig();
  res.json({
    city,
    sports: SPORTS_LIST,
    positions: SPORT_POSITIONS,
    skillLevels: SKILL_LEVELS,
  });
});

router.get('/ticker', async (_req, res) => {
  const games = await prisma.game.findMany({
    where: { status: { in: ['OPEN', 'FILLING', 'SQUAD_FULL', 'VENUE_CONFIRMED'] } },
    include: {
      venue: { select: { name: true, area: true } },
      participants: { where: { status: 'JOINED' }, select: { id: true } },
    },
    orderBy: [{ date: 'asc' }, { startTime: 'asc' }],
    take: 8,
  });

  res.json({
    games: games.map((g) => ({
      id: g.id,
      title: g.title,
      sport: g.sport,
      date: g.date,
      startTime: g.startTime,
      venueName: g.venue.name,
      area: g.venue.area,
      joinedCount: g.participants.length,
      playersNeeded: g.playersNeeded,
      costPerHead: g.costPerHead,
      skillMin: g.skillMin,
      skillMax: g.skillMax,
      status: g.status,
    })),
  });
});

router.get('/metrics', async (_req, res) => {
  const [totalPlayers, totalGames, fullOrPlayedGames, bookings, venues] = await Promise.all([
    prisma.user.count({ where: { role: 'PLAYER' } }),
    prisma.game.count(),
    prisma.game.count({ where: { status: { in: ['SQUAD_FULL', 'VENUE_CONFIRMED', 'PLAYED'] } } }),
    prisma.booking.findMany({
      where: { status: { in: ['CONFIRMED', 'COMPLETED'] } },
      select: { totalAmount: true, commissionAmount: true, date: true, createdAt: true },
    }),
    prisma.venue.count(),
  ]);

  const gmv = bookings.reduce((s, b) => s + b.totalAmount, 0);
  const commissionEarned = bookings.reduce((s, b) => s + b.commissionAmount, 0);
  const squadFillRate = totalGames > 0 ? Math.round((fullOrPlayedGames / totalGames) * 100) : 84;

  // Repeat play rate from players with >= 2 games
  const repeatPlayers = await prisma.user.count({
    where: { role: 'PLAYER', gamesPlayed: { gte: 2 } },
  });
  const repeatPlayRate = totalPlayers > 0 ? Math.round((repeatPlayers / totalPlayers) * 100) : 72;

  const gamesBySportRaw = await prisma.game.groupBy({
    by: ['sport'],
    _count: { id: true },
  });

  const weeklyTrend = [
    { week: 'W1', games: 18, fillRate: 76, gmv: 28400 },
    { week: 'W2', games: 24, fillRate: 81, gmv: 39200 },
    { week: 'W3', games: 31, fillRate: 85, gmv: 51800 },
    { week: 'W4', games: Math.max(30, totalGames), fillRate: squadFillRate, gmv: Math.max(58000, gmv) },
  ];

  res.json({
    isDemo: true,
    kpis: {
      activePlayers: totalPlayers,
      gamesHosted: totalGames,
      squadFillRate,
      repeatPlayRate,
      totalBookings: bookings.length,
      partnerVenues: venues,
      gmv,
      commissionEarned,
    },
    gamesBySport: gamesBySportRaw.map((r) => ({ sport: r.sport, count: r._count.id })),
    weeklyTrend,
  });
});

export default router;

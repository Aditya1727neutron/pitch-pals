import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { AuthedRequest, requireAuth } from '../middleware/auth.js';

const router = Router();

router.get('/', requireAuth, async (req: AuthedRequest, res) => {
  const sport = req.query.sport as string | undefined;
  const viewer = await prisma.user.findUnique({
    where: { id: req.userId },
    select: { college: true },
  });

  const squads = await prisma.squad.findMany({
    where: sport && sport !== 'All' ? { sport } : {},
    include: {
      captain: { select: { id: true, name: true, avatarColor: true } },
      _count: { select: { members: true } },
    },
    orderBy: { points: 'desc' },
  });

  const players = await prisma.user.findMany({
    where: { role: 'PLAYER', college: { not: null } },
    select: { college: true, campusVerified: true, gamesPlayed: true, reliabilityScore: true },
  });

  const collegeMap = new Map<
    string,
    { college: string; totalPoints: number; squadsCount: number; playersCount: number; gamesPlayed: number; reliabilitySum: number }
  >();

  for (const p of players) {
    if (!p.college) continue;
    const entry = collegeMap.get(p.college) || {
      college: p.college,
      totalPoints: 0,
      squadsCount: 0,
      playersCount: 0,
      gamesPlayed: 0,
      reliabilitySum: 0,
    };
    entry.playersCount += 1;
    entry.gamesPlayed += p.gamesPlayed;
    entry.reliabilitySum += p.reliabilityScore;
    entry.totalPoints += p.gamesPlayed * 25 + (p.campusVerified ? 40 : 15);
    collegeMap.set(p.college, entry);
  }

  for (const s of squads) {
    if (!s.college) continue;
    const entry = collegeMap.get(s.college) || {
      college: s.college,
      totalPoints: 0,
      squadsCount: 0,
      playersCount: 0,
      gamesPlayed: 0,
      reliabilitySum: 0,
    };
    entry.squadsCount += 1;
    entry.totalPoints += s.points;
    collegeMap.set(s.college, entry);
  }

  const colleges = Array.from(collegeMap.values())
    .map((c) => ({
      college: c.college,
      totalPoints: c.totalPoints,
      squadsCount: c.squadsCount,
      playersCount: c.playersCount,
      gamesPlayed: c.gamesPlayed,
      avgReliability: c.playersCount > 0 ? Math.round(c.reliabilitySum / c.playersCount) : 90,
      isMyCollege: Boolean(viewer?.college && c.college === viewer.college),
    }))
    .sort((a, b) => b.totalPoints - a.totalPoints)
    .map((c, idx) => ({ rank: idx + 1, ...c }));

  const rankedSquads = squads.map((s, idx) => ({
    rank: idx + 1,
    id: s.id,
    name: s.name,
    sport: s.sport,
    crest: s.crest,
    college: s.college,
    points: s.points,
    captain: s.captain,
    memberCount: s._count.members,
    isMyCollege: Boolean(viewer?.college && s.college === viewer.college),
  }));

  return res.json({
    myCollege: viewer?.college || null,
    colleges,
    squads: rankedSquads,
  });
});

export default router;

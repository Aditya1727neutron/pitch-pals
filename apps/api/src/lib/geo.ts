export const SKILL_LEVELS = ['Beginner', 'Intermediate', 'Advanced', 'Competitive'] as const;
export type SkillLevel = (typeof SKILL_LEVELS)[number];

export const SPORTS_LIST = [
  'Football',
  'Cricket',
  'Badminton',
  'Basketball',
  'Tennis',
  'Volleyball',
  'Padel',
  'Table Tennis',
] as const;

export const SPORT_POSITIONS: Record<string, string[]> = {
  Football: ['GK', 'Defender', 'Midfield', 'Striker', 'Flex'],
  Cricket: ['Batter', 'Bowler', 'All-rounder', 'Wicketkeeper', 'Flex'],
  Badminton: ['Singles', 'Doubles Front', 'Doubles Back', 'Mixed', 'Flex'],
  Basketball: ['Point Guard', 'Shooting Guard', 'Forward', 'Center', 'Flex'],
  Tennis: ['Singles', 'Doubles', 'Baseline', 'Net Player', 'Flex'],
  Volleyball: ['Setter', 'Spiker', 'Libero', 'Blocker', 'Flex'],
  Padel: ['Left Side', 'Right Side', 'All-court', 'Flex'],
  'Table Tennis': ['Offensive', 'Defensive', 'All-round', 'Doubles', 'Flex'],
};

export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

/**
 * Deterministically fuzz player coordinates by ~400-500m for map privacy.
 */
export function fuzzCoords(lat: number, lng: number, seedStr: string): { lat: number; lng: number } {
  let hash = 0;
  for (let i = 0; i < seedStr.length; i++) {
    hash = (hash * 31 + seedStr.charCodeAt(i)) % 10000;
  }
  const angle = ((hash % 360) * Math.PI) / 180;
  const offsetKm = 0.35 + ((hash % 20) / 100); // 0.35 to 0.54 km
  const dLat = (offsetKm / 111.32) * Math.cos(angle);
  const dLng = (offsetKm / (111.32 * Math.cos((lat * Math.PI) / 180))) * Math.sin(angle);
  return {
    lat: Math.round((lat + dLat) * 10000) / 10000,
    lng: Math.round((lng + dLng) * 10000) / 10000,
  };
}

export function skillRank(level: string): number {
  const idx = SKILL_LEVELS.indexOf(level as SkillLevel);
  return idx === -1 ? 1 : idx;
}

export function computeMatchPercentage(params: {
  userSports: Array<{ sport: string; level: string; position?: string }>;
  targetSport: string;
  skillMin: string;
  skillMax: string;
  distanceKm: number;
  reliabilityScore: number;
}): number {
  let score = 50;
  const matchedSport = params.userSports.find((s) => s.sport === params.targetSport);
  if (matchedSport) {
    score += 25;
    const rank = skillRank(matchedSport.level);
    const minRank = skillRank(params.skillMin);
    const maxRank = skillRank(params.skillMax);
    if (rank >= minRank && rank <= maxRank) {
      score += 15;
    } else if (Math.abs(rank - minRank) === 1 || Math.abs(rank - maxRank) === 1) {
      score += 5;
    }
  }
  if (params.distanceKm <= 3) score += 7;
  else if (params.distanceKm <= 7) score += 4;
  else if (params.distanceKm <= 12) score += 1;

  if (params.reliabilityScore >= 90) score += 3;
  return Math.min(99, Math.max(40, score));
}

export function calculateReliabilityScore(params: {
  gamesPlayed: number;
  onTimeCount: number;
  totalRatings: number;
  ratingSum: number;
  noShowCount: number;
}): number {
  if (params.gamesPlayed === 0) return 90;
  const attendanceRate = Math.max(0, (params.gamesPlayed - params.noShowCount) / params.gamesPlayed);
  const onTimeRate = params.onTimeCount / params.gamesPlayed;
  const avgRating = params.totalRatings > 0 ? params.ratingSum / params.totalRatings : 4.5;
  const ratingNorm = avgRating / 5;
  const raw = attendanceRate * 45 + onTimeRate * 30 + ratingNorm * 25 - params.noShowCount * 6;
  return Math.max(30, Math.min(99, Math.round(raw)));
}

export function safeJsonParse<T>(value: string | null | undefined, fallback: T): T {
  if (!value) return fallback;
  try {
    return JSON.parse(value) as T;
  } catch {
    return fallback;
  }
}

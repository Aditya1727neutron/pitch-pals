export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export async function apiFetch<T = any>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers || {}),
    },
    ...init,
  });

  if (!res.ok) {
    let msg = `Request failed (${res.status})`;
    try {
      const data = await res.json();
      if (data?.error) msg = data.error;
    } catch {
      // ignore non-json
    }
    throw new ApiError(msg, res.status);
  }

  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

export interface UserSportPref {
  sport: string;
  level: 'Beginner' | 'Intermediate' | 'Advanced' | 'Competitive';
  position: string;
}

export interface User {
  id: string;
  name: string;
  email?: string;
  role: 'PLAYER' | 'VENUE_OWNER';
  college?: string | null;
  campusVerified: boolean;
  area: string;
  lat: number | null;
  lng: number | null;
  radiusKm: number;
  bio?: string | null;
  sports: UserSportPref[];
  availability: { weekdays: boolean; weekends: boolean; slots: string[] };
  badges: string[];
  reliabilityScore: number;
  gamesPlayed: number;
  onTimeCount: number;
  totalRatings: number;
  ratingAvg: number;
  noShowCount: number;
  isPremium: boolean;
  walletBalance?: number;
  shareLocation: boolean;
  showOnline: boolean;
  notifyGameUpdates?: boolean;
  notifyChatMessages?: boolean;
  isDemo: boolean;
  onboardingCompleted: boolean;
  avatarColor: string;
  distanceKm?: number | null;
  isOnline?: boolean;
}

export interface CityConfig {
  id: string;
  name: string;
  centre: { lat: number; lng: number };
  neighbourhoods: Array<{ name: string; lat: number; lng: number }>;
}

export const SPORTS = [
  'Football',
  'Cricket',
  'Badminton',
  'Basketball',
  'Tennis',
  'Volleyball',
  'Padel',
  'Table Tennis',
] as const;

export const SKILL_LEVELS = ['Beginner', 'Intermediate', 'Advanced', 'Competitive'] as const;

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

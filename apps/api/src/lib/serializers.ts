import { User, Venue } from '@prisma/client';
import { safeJsonParse, haversineKm, fuzzCoords } from './geo.js';

export interface UserSportPref {
  sport: string;
  level: string;
  position: string;
}

export interface UserAvailability {
  weekdays: boolean;
  weekends: boolean;
  slots: string[];
}

export function serializeUser(user: User, viewerLat?: number, viewerLng?: number, fuzzLocation = false) {
  const sports = safeJsonParse<UserSportPref[]>(user.sportsJson, []);
  const availability = safeJsonParse<UserAvailability>(user.availabilityJson, {
    weekdays: true,
    weekends: true,
    slots: ['Evening (6-9 PM)'],
  });
  const badges = safeJsonParse<string[]>(user.badgesJson, []);

  const coords = fuzzLocation && user.shareLocation
    ? fuzzCoords(user.lat, user.lng, user.id)
    : { lat: user.lat, lng: user.lng };

  const distanceKm =
    viewerLat !== undefined && viewerLng !== undefined && user.shareLocation
      ? haversineKm(viewerLat, viewerLng, coords.lat, coords.lng)
      : null;

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    college: user.college,
    campusVerified: user.campusVerified,
    area: user.area,
    lat: user.shareLocation ? coords.lat : null,
    lng: user.shareLocation ? coords.lng : null,
    radiusKm: user.radiusKm,
    bio: user.bio,
    sports,
    availability,
    badges,
    reliabilityScore: user.reliabilityScore,
    gamesPlayed: user.gamesPlayed,
    onTimeCount: user.onTimeCount,
    totalRatings: user.totalRatings,
    ratingAvg: user.totalRatings > 0 ? Math.round((user.ratingSum / user.totalRatings) * 10) / 10 : 4.8,
    noShowCount: user.noShowCount,
    isPremium: user.isPremium,
    walletBalance: user.walletBalance,
    shareLocation: user.shareLocation,
    showOnline: user.showOnline,
    notifyGameUpdates: user.notifyGameUpdates,
    notifyChatMessages: user.notifyChatMessages,
    isDemo: user.isDemo,
    onboardingCompleted: user.onboardingCompleted,
    avatarColor: user.avatarColor,
    distanceKm,
    createdAt: user.createdAt,
  };
}

export function serializePublicPlayer(user: User, viewerLat?: number, viewerLng?: number, isOnline = false) {
  const full = serializeUser(user, viewerLat, viewerLng, true);
  // Strip private fields
  const { email: _email, walletBalance: _wb, notifyGameUpdates: _n1, notifyChatMessages: _n2, ...pub } = full;
  return {
    ...pub,
    isOnline: user.showOnline ? isOnline : false,
  };
}

export function serializeVenue(venue: Venue, viewerLat?: number, viewerLng?: number) {
  const sports = safeJsonParse<string[]>(venue.sportsJson, []);
  const amenities = safeJsonParse<string[]>(venue.amenitiesJson, []);
  const distanceKm =
    viewerLat !== undefined && viewerLng !== undefined
      ? haversineKm(viewerLat, viewerLng, venue.lat, venue.lng)
      : null;

  return {
    id: venue.id,
    ownerId: venue.ownerId,
    name: venue.name,
    area: venue.area,
    address: venue.address,
    lat: venue.lat,
    lng: venue.lng,
    sports,
    pricePerHour: venue.pricePerHour,
    peakPricePerHour: venue.peakPricePerHour,
    rating: venue.rating,
    amenities,
    openHours: venue.openHours,
    featured: venue.featured,
    description: venue.description,
    distanceKm,
    createdAt: venue.createdAt,
  };
}

import React, { lazy, Suspense, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { apiFetch } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { SkeletonCard } from '../../components/UI';
import type { MapPin as PitchMapPin } from '../../components/PitchMap';

const PitchMap = lazy(() => import('../../components/PitchMap'));

export default function LiveMapPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [center, setCenter] = useState({ lat: user?.lat ?? 28.5494, lng: user?.lng ?? 77.2001 });
  const [radiusKm, setRadiusKm] = useState(12);
  const [showGames, setShowGames] = useState(true);
  const [showPlayers, setShowPlayers] = useState(true);
  const [showVenues, setShowVenues] = useState(true);

  const { data, isLoading } = useQuery({
    queryKey: ['live-nearby', center.lat, center.lng, radiusKm],
    queryFn: () =>
      apiFetch<{ games: any[]; players: any[]; venues: any[] }>(
        `/api/live-nearby?lat=${center.lat}&lng=${center.lng}&maxDistance=${radiusKm}`
      ),
  });

  const pins: PitchMapPin[] = useMemo(() => {
    const out: PitchMapPin[] = [];
    if (showGames && data?.games) {
      for (const g of data.games) {
        out.push({
          id: g.id,
          kind: 'game',
          lat: g.lat,
          lng: g.lng,
          sport: g.sport,
          badge: `GAME · ${g.joinedCount}/${g.playersNeeded}`,
          title: g.title,
          subtitle: `${g.date} ${g.startTime} · ${g.venueName}`,
          meta: `₹${g.costPerHead}/head · ${g.distanceKm} km`,
          actionLabel: 'Open Game',
          onAction: () => navigate(`/app/games/${g.id}`),
        });
      }
    }
    if (showVenues && data?.venues) {
      for (const v of data.venues) {
        out.push({
          id: v.id,
          kind: 'venue',
          lat: v.lat,
          lng: v.lng,
          sport: v.sports?.[0],
          badge: 'TURF / COURT',
          title: v.name,
          subtitle: `${v.area} · ${v.sports.join(', ')}`,
          meta: `₹${v.pricePerHour}/hr · ${v.distanceKm} km`,
          actionLabel: 'View Venue',
          onAction: () => navigate(`/app/venues/${v.id}`),
        });
      }
    }
    if (showPlayers && data?.players) {
      for (const p of data.players) {
        if (p.lat === null || p.lng === null) continue;
        out.push({
          id: p.id,
          kind: 'player',
          lat: p.lat,
          lng: p.lng,
          badge: 'PLAYER (~500m)',
          title: p.name,
          subtitle: p.college || p.area,
          meta: `${p.reliabilityScore}% reliable · ${p.distanceKm} km`,
          actionLabel: 'View Profile',
          onAction: () => navigate(`/app/u/${p.id}`),
        });
      }
    }
    return out;
  }, [data, showGames, showPlayers, showVenues, navigate]);

  return (
    <div className="space-y-4 animate-page-enter">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-headline text-3xl text-[var(--text)]">LIVE NEARBY RADAR</h1>
          <p className="text-sm text-[var(--muted)]">
            Toggle open games, partner turfs, and nearby players (pins fuzzed ~500m).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 pp-card px-4 py-2 text-xs">
          <label className="flex items-center gap-1.5 cursor-pointer font-bold">
            <input type="checkbox" checked={showGames} onChange={(e) => setShowGames(e.target.checked)} className="accent-[var(--lime)]" />
            <span>Games ({data?.games?.length || 0})</span>
          </label>
          <label className="flex items-center gap-1.5 cursor-pointer font-bold">
            <input type="checkbox" checked={showVenues} onChange={(e) => setShowVenues(e.target.checked)} className="accent-[var(--lime)]" />
            <span>Venues ({data?.venues?.length || 0})</span>
          </label>
          <label className="flex items-center gap-1.5 cursor-pointer font-bold">
            <input type="checkbox" checked={showPlayers} onChange={(e) => setShowPlayers(e.target.checked)} className="accent-[var(--lime)]" />
            <span>Players ({data?.players?.length || 0})</span>
          </label>
          <label className="flex items-center gap-2 pl-2 border-l border-[var(--line)]">
            <span className="text-[var(--muted)] font-semibold">{radiusKm} km</span>
            <input type="range" min={2} max={25} value={radiusKm} onChange={(e) => setRadiusKm(Number(e.target.value))} className="accent-[var(--lime)]" />
          </label>
        </div>
      </div>

      {isLoading ? (
        <SkeletonCard lines={8} />
      ) : (
        <Suspense fallback={<SkeletonCard lines={8} />}>
          <PitchMap
            center={center}
            radiusKm={radiusKm}
            pins={pins}
            height="600px"
            onSearchArea={(lat, lng) => setCenter({ lat, lng })}
            onUseLocation={(lat, lng) => setCenter({ lat, lng })}
          />
        </Suspense>
      )}
    </div>
  );
}

import React, { lazy, Suspense, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Heart, MapPin, Search, Star } from 'lucide-react';
import { apiFetch, SPORTS } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../components/Toast';
import { VenueCourtIllustration } from '../../components/SportArt';
import { EmptyState, SkeletonCard } from '../../components/UI';
import type { MapPin as PitchMapPin } from '../../components/PitchMap';

const PitchMap = lazy(() => import('../../components/PitchMap'));

export default function VenuesPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [sport, setSport] = useState('All');
  const [maxPrice, setMaxPrice] = useState(1500);
  const [maxDistance, setMaxDistance] = useState(25);
  const [search, setSearch] = useState('');
  const [center, setCenter] = useState({ lat: user?.lat ?? 28.5494, lng: user?.lng ?? 77.2001 });

  const qs = new URLSearchParams({
    sport,
    maxPrice: String(maxPrice),
    maxDistance: String(maxDistance),
    search,
    lat: String(center.lat),
    lng: String(center.lng),
  }).toString();

  const { data, isLoading } = useQuery({
    queryKey: ['venues-list', qs],
    queryFn: () => apiFetch<{ venues: any[] }>(`/api/venues?${qs}`),
  });

  const favMutation = useMutation({
    mutationFn: (id: string) => apiFetch<{ isFavourite: boolean }>(`/api/venues/${id}/favourite`, { method: 'POST' }),
    onSuccess: (res) => {
      toast(res.isFavourite ? 'Saved to favourites' : 'Removed from favourites');
      queryClient.invalidateQueries({ queryKey: ['venues-list'] });
    },
  });

  const venues = data?.venues || [];

  const pins: PitchMapPin[] = useMemo(
    () =>
      venues.map((v) => ({
        id: v.id,
        kind: 'venue',
        lat: v.lat,
        lng: v.lng,
        sport: v.sports?.[0],
        badge: v.featured ? 'Featured' : undefined,
        title: v.name,
        subtitle: `${v.area} · ${v.distanceKm} km`,
        meta: `₹${v.pricePerHour}/hr · ★ ${v.rating}`,
        actionLabel: 'Book Slot',
        onAction: () => navigate(`/app/venues/${v.id}`),
      })),
    [venues, navigate]
  );

  return (
    <div className="space-y-5 animate-page-enter">
      <div>
        <h1 className="font-headline text-3xl text-[var(--text)]">VENUES &amp; TURFS NEAR YOU</h1>
        <p className="text-sm text-[var(--muted)]">
          Verified local pitches and indoor courts with instant split-pay squad booking.
        </p>
      </div>

      <div className="pp-card p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-center">
        <div className="relative">
          <Search className="w-4 h-4 text-[var(--muted)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search turf or area..."
            className="pp-input pl-9 py-2 text-xs"
          />
        </div>
        <select value={sport} onChange={(e) => setSport(e.target.value)} className="pp-input py-2 text-xs">
          <option value="All">All Sports</option>
          {SPORTS.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <label className="text-xs flex items-center gap-2">
          <span className="text-[var(--muted)] font-semibold shrink-0">Max ₹{maxPrice}/hr</span>
          <input type="range" min={300} max={1500} step={50} value={maxPrice} onChange={(e) => setMaxPrice(Number(e.target.value))} className="w-full accent-[var(--lime)]" />
        </label>
        <label className="text-xs flex items-center gap-2">
          <span className="text-[var(--muted)] font-semibold shrink-0">Within {maxDistance} km</span>
          <input type="range" min={2} max={30} value={maxDistance} onChange={(e) => setMaxDistance(Number(e.target.value))} className="w-full accent-[var(--lime)]" />
        </label>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-7 grid grid-cols-1 md:grid-cols-2 gap-4">
          {isLoading ? (
            [1, 2, 3, 4].map((i) => <SkeletonCard key={i} lines={4} />)
          ) : venues.length === 0 ? (
            <div className="md:col-span-2">
              <EmptyState
                icon={<MapPin className="w-6 h-6" />}
                title="NO VENUES MATCH"
                description="Try increasing max hourly rate or distance radius."
              />
            </div>
          ) : (
            venues.map((v) => (
              <div key={v.id} className="pp-card overflow-hidden flex flex-col">
                <div className="relative">
                  <VenueCourtIllustration sport={v.sports?.[0] || 'Football'} className="w-full h-32" />
                  {v.featured && (
                    <span className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-[var(--lime)] text-[var(--lime-ink)]">
                      Featured
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => favMutation.mutate(v.id)}
                    aria-label="Toggle favourite venue"
                    className="absolute top-2.5 right-2.5 p-1.5 rounded-full bg-[var(--surface)] border border-[var(--line)]"
                  >
                    <Heart
                      className={`w-4 h-4 ${
                        v.isFavourite ? 'fill-[var(--red)] text-[var(--red)]' : 'text-[var(--muted)]'
                      }`}
                    />
                  </button>
                </div>

                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <Link to={`/app/venues/${v.id}`} className="font-headline text-lg text-[var(--text)] hover:text-[var(--lime-text)]">
                        {v.name}
                      </Link>
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-[var(--amber)] shrink-0">
                        <Star className="w-3.5 h-3.5 fill-[var(--amber)]" /> {v.rating}
                      </span>
                    </div>
                    <p className="text-xs text-[var(--muted)] mt-0.5">
                      {v.area} · {v.distanceKm} km · {v.openHours}
                    </p>
                    <div className="flex flex-wrap gap-1 mt-2">
                      {v.sports.map((s: string) => (
                        <span key={s} className="text-[10px] font-bold px-2 py-0.5 rounded bg-[var(--raised)] border border-[var(--line)]">
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* Today's slots strip */}
                  <div className="space-y-1.5 pt-2 border-t border-[var(--line)]">
                    <p className="text-[10px] font-bold uppercase text-[var(--muted)]">Today&apos;s open slots</p>
                    <div className="flex flex-wrap gap-1.5">
                      {(v.todaySlots || []).slice(0, 4).map((sl: any) => (
                        <Link
                          key={sl.id}
                          to={`/app/venues/${v.id}?slot=${sl.id}`}
                          className="px-2 py-1 rounded-md bg-[var(--raised)] border border-[var(--line)] text-[11px] font-semibold hover:border-[var(--lime)]"
                        >
                          {sl.startTime}
                        </Link>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-[var(--line)]">
                    <span className="text-sm font-extrabold text-[var(--text)]">
                      ₹{v.pricePerHour}<span className="text-xs font-normal text-[var(--muted)]">/hr</span>
                    </span>
                    <Link to={`/app/venues/${v.id}`} className="pp-btn-primary text-xs py-1.5 px-3.5">
                      View &amp; Book
                    </Link>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        <div className="xl:col-span-5">
          <div className="sticky top-20">
            <Suspense fallback={<SkeletonCard lines={6} />}>
              <PitchMap
                center={center}
                radiusKm={maxDistance}
                pins={pins}
                height="520px"
                onSearchArea={(lat, lng) => setCenter({ lat, lng })}
                onUseLocation={(lat, lng) => setCenter({ lat, lng })}
              />
            </Suspense>
          </div>
        </div>
      </div>
    </div>
  );
}

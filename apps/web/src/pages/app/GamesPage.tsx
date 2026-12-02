import React, { lazy, Suspense, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { List, Map as MapIcon, PlusCircle, Search, SlidersHorizontal } from 'lucide-react';
import { apiFetch, SKILL_LEVELS, SPORTS } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../components/Toast';
import { EmptyState, ProgressRing, SkeletonCard, StatusBadge } from '../../components/UI';
import type { MapPin as PitchMapPin } from '../../components/PitchMap';

const PitchMap = lazy(() => import('../../components/PitchMap'));

export default function GamesPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();

  const [viewMode, setViewMode] = useState<'split' | 'list' | 'map'>('split');
  const [sport, setSport] = useState('All');
  const [skill, setSkill] = useState('All');
  const [dateFilter, setDateFilter] = useState('all');
  const [maxDistance, setMaxDistance] = useState(20);
  const [maxCost, setMaxCost] = useState(500);
  const [spotsLeftOnly, setSpotsLeftOnly] = useState(false);
  const [collegeOnly, setCollegeOnly] = useState(false);
  const [sort, setSort] = useState('soonest');
  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [center, setCenter] = useState({
    lat: user?.lat ?? 28.5494,
    lng: user?.lng ?? 77.2001,
  });

  const queryStr = new URLSearchParams({
    sport,
    skill,
    date: dateFilter,
    maxDistance: String(maxDistance),
    maxCost: String(maxCost),
    spotsLeft: String(spotsLeftOnly),
    collegeOnly: String(collegeOnly),
    sort,
    search,
    lat: String(center.lat),
    lng: String(center.lng),
  }).toString();

  const { data, isLoading } = useQuery({
    queryKey: ['games-discover', queryStr],
    queryFn: () => apiFetch<{ games: any[] }>(`/api/games?${queryStr}`),
  });

  const joinMutation = useMutation({
    mutationFn: (gameId: string) => apiFetch(`/api/games/${gameId}/join`, { method: 'POST', body: JSON.stringify({}) }),
    onSuccess: (res: any) => {
      toast(
        res.status === 'WAITLIST'
          ? 'Added to waitlist'
          : res.gameStatus === 'VENUE_CONFIRMED'
            ? 'Squad full! Venue confirmed!'
            : 'Joined squad! Share held safely.'
      );
      queryClient.invalidateQueries({ queryKey: ['games-discover'] });
      queryClient.invalidateQueries({ queryKey: ['player-dashboard'] });
    },
    onError: (err: any) => toast(err.message, 'error'),
  });

  const leaveMutation = useMutation({
    mutationFn: (gameId: string) => apiFetch(`/api/games/${gameId}/leave`, { method: 'POST' }),
    onSuccess: (res: any) => {
      toast(`Left game${res.refunded ? ` · ₹${res.refunded} refunded` : ''}`);
      queryClient.invalidateQueries({ queryKey: ['games-discover'] });
      queryClient.invalidateQueries({ queryKey: ['player-dashboard'] });
    },
    onError: (err: any) => toast(err.message, 'error'),
  });

  const games = data?.games || [];

  const pins: PitchMapPin[] = useMemo(
    () =>
      games.map((g) => ({
        id: g.id,
        kind: 'game',
        lat: g.venue.lat,
        lng: g.venue.lng,
        sport: g.sport,
        badge: `${g.matchPct}% match`,
        title: g.title,
        subtitle: `${g.date} · ${g.startTime} · ${g.venue.name}`,
        meta: `${g.joinedCount}/${g.playersNeeded} joined · ₹${g.costPerHead}/head`,
        actionLabel: 'View Game',
        onAction: () => navigate(`/app/games/${g.id}`),
      })),
    [games, navigate]
  );

  return (
    <div className="space-y-5 animate-page-enter">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-headline text-3xl text-[var(--text)]">DISCOVER OPEN GAMES</h1>
          <p className="text-sm text-[var(--muted)]">
            Matched by sport, skill band, reliability, and distance from {user?.area}.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-xl border border-[var(--line)] bg-[var(--surface)] p-1 text-xs">
            {[
              { id: 'split', label: 'Split', icon: SlidersHorizontal },
              { id: 'list', label: 'List', icon: List },
              { id: 'map', label: 'Map', icon: MapIcon },
            ].map((m) => {
              const Icon = m.icon;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setViewMode(m.id as any)}
                  className={`px-3 py-1.5 rounded-lg font-bold inline-flex items-center gap-1.5 ${
                    viewMode === m.id ? 'bg-[var(--lime)] text-[var(--lime-ink)]' : 'text-[var(--muted)]'
                  } ${m.id === 'split' ? 'hidden xl:inline-flex' : ''}`}
                >
                  <Icon className="w-3.5 h-3.5" /> {m.label}
                </button>
              );
            })}
          </div>
          <Link to="/app/games/new" className="pp-btn-primary text-xs py-2 px-3.5">
            <PlusCircle className="w-4 h-4" /> Host Game
          </Link>
        </div>
      </div>

      {/* Filters */}
      <div className="pp-card p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <div className="relative lg:col-span-2">
            <Search className="w-4 h-4 text-[var(--muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search turf, game, host..."
              className="pp-input pl-9 py-2 text-xs"
            />
          </div>

          <select value={sport} onChange={(e) => setSport(e.target.value)} className="pp-input py-2 text-xs" aria-label="Filter by sport">
            <option value="All">All Sports</option>
            {SPORTS.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>

          <select value={skill} onChange={(e) => setSkill(e.target.value)} className="pp-input py-2 text-xs" aria-label="Filter by skill">
            <option value="All">Any Skill</option>
            {SKILL_LEVELS.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>

          <select value={dateFilter} onChange={(e) => setDateFilter(e.target.value)} className="pp-input py-2 text-xs" aria-label="Filter by date">
            <option value="all">All Upcoming Dates</option>
            <option value="today">Today</option>
            <option value="tomorrow">Tomorrow</option>
          </select>

          <select value={sort} onChange={(e) => setSort(e.target.value)} className="pp-input py-2 text-xs" aria-label="Sort games">
            <option value="soonest">Sort: Soonest</option>
            <option value="nearest">Sort: Nearest</option>
            <option value="match">Sort: Best Match %</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-6 pt-2 border-t border-[var(--line)] text-xs">
          <label className="flex items-center gap-2">
            <span className="text-[var(--muted)] font-semibold">Max distance: <strong className="text-[var(--lime-text)]">{maxDistance} km</strong></span>
            <input type="range" min={2} max={30} value={maxDistance} onChange={(e) => setMaxDistance(Number(e.target.value))} className="accent-[var(--lime)]" />
          </label>

          <label className="flex items-center gap-2">
            <span className="text-[var(--muted)] font-semibold">Max ₹/head: <strong className="text-[var(--text)]">₹{maxCost}</strong></span>
            <input type="range" min={50} max={500} step={25} value={maxCost} onChange={(e) => setMaxCost(Number(e.target.value))} className="accent-[var(--lime)]" />
          </label>

          <label className="flex items-center gap-1.5 cursor-pointer font-semibold">
            <input type="checkbox" checked={spotsLeftOnly} onChange={(e) => setSpotsLeftOnly(e.target.checked)} className="accent-[var(--lime)]" />
            <span>Open spots only</span>
          </label>

          {user?.college && (
            <label className="flex items-center gap-1.5 cursor-pointer font-semibold">
              <input type="checkbox" checked={collegeOnly} onChange={(e) => setCollegeOnly(e.target.checked)} className="accent-[var(--lime)]" />
              <span>{user.college} only</span>
            </label>
          )}
        </div>
      </div>

      {/* Split View: List + Map */}
      <div className={`grid gap-6 ${viewMode === 'split' ? 'xl:grid-cols-12' : 'grid-cols-1'}`}>
        {viewMode !== 'map' && (
          <div className={`${viewMode === 'split' ? 'xl:col-span-7' : ''} space-y-3`}>
            {isLoading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => <SkeletonCard key={i} lines={3} />)}
              </div>
            ) : games.length === 0 ? (
              <EmptyState
                icon={<Search className="w-6 h-6" />}
                title="NO GAMES MATCH THOSE FILTERS"
                description="Try widening your distance radius or create a new game at a nearby turf."
                action={
                  <Link to="/app/games/new" className="pp-btn-primary text-xs">
                    Post a New Game
                  </Link>
                }
              />
            ) : (
              games.map((g) => (
                <div key={g.id} className="pp-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-[var(--lime)]/70 transition-colors">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[11px] font-extrabold uppercase px-2 py-0.5 rounded bg-[var(--raised)] text-[var(--lime-text)] border border-[var(--line)]">
                        {g.sport}
                      </span>
                      <span className="text-[11px] font-bold text-[var(--lime-text)]">
                        {g.matchPct}% Match
                      </span>
                      <StatusBadge status={g.status} />
                      {g.visibility === 'COLLEGE_ONLY' && (
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[var(--raised)] text-[var(--muted)]">
                          {g.collegeFilter || 'Campus Only'}
                        </span>
                      )}
                    </div>
                    <Link to={`/app/games/${g.id}`} className="block font-headline text-xl text-[var(--text)] hover:text-[var(--lime-text)]">
                      {g.title}
                    </Link>
                    <p className="text-xs text-[var(--muted)]">
                      {g.date} · {g.startTime}–{g.endTime} · {g.venue.name} ({g.distanceKm} km) · {g.skillMin}–{g.skillMax}
                    </p>
                  </div>

                  <div className="flex items-center gap-4 shrink-0">
                    <ProgressRing value={g.joinedCount} max={g.playersNeeded} size={56} strokeWidth={5} />
                    <div className="text-right space-y-1.5">
                      <p className="text-sm font-extrabold text-[var(--text)]">₹{g.costPerHead}/head</p>
                      {g.isJoined ? (
                        <button
                          type="button"
                          onClick={() => leaveMutation.mutate(g.id)}
                          className="pp-btn-secondary text-xs py-1.5 px-3"
                        >
                          Leave
                        </button>
                      ) : g.isWaitlisted ? (
                        <Link to={`/app/games/${g.id}`} className="pp-btn-secondary text-xs py-1.5 px-3">
                          Waitlisted
                        </Link>
                      ) : (
                        <button
                          type="button"
                          onClick={() => joinMutation.mutate(g.id)}
                          className="pp-btn-primary text-xs py-1.5 px-3.5"
                        >
                          {g.spotsLeft > 0 ? 'Join Squad' : 'Join Waitlist'}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {viewMode !== 'list' && (
          <div className={`${viewMode === 'split' ? 'xl:col-span-5' : ''}`}>
            <div className="sticky top-20">
              <Suspense fallback={<SkeletonCard lines={6} />}>
                <PitchMap
                  center={center}
                  radiusKm={maxDistance}
                  pins={pins}
                  height={viewMode === 'map' ? '560px' : '520px'}
                  onSearchArea={(lat, lng) => setCenter({ lat, lng })}
                  onUseLocation={(lat, lng) => setCenter({ lat, lng })}
                />
              </Suspense>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

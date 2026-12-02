import React, { lazy, Suspense, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation, useQuery } from '@tanstack/react-query';
import { MessageSquare, Search, Shield, UserPlus, X } from 'lucide-react';
import { apiFetch, SKILL_LEVELS, SPORTS } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../components/Toast';
import { Avatar, EmptyState, SkeletonCard, VerifiedBadge } from '../../components/UI';
import type { MapPin as PitchMapPin } from '../../components/PitchMap';

const PitchMap = lazy(() => import('../../components/PitchMap'));

export default function PlayersPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const [sport, setSport] = useState('All');
  const [skill, setSkill] = useState('All');
  const [position, setPosition] = useState('');
  const [maxDistance, setMaxDistance] = useState(15);
  const [minReliability, setMinReliability] = useState(60);
  const [onlineOnly, setOnlineOnly] = useState(false);
  const [search, setSearch] = useState('');
  const [center, setCenter] = useState({ lat: user?.lat ?? 28.5494, lng: user?.lng ?? 77.2001 });

  const [modalPlayer, setModalPlayer] = useState<any>(null);
  const [modalMode, setModalMode] = useState<'squad' | 'game' | null>(null);

  const queryStr = new URLSearchParams({
    sport,
    skill,
    position: position || 'All',
    maxDistance: String(maxDistance),
    minReliability: String(minReliability),
    onlineOnly: String(onlineOnly),
    search,
    lat: String(center.lat),
    lng: String(center.lng),
  }).toString();

  const { data, isLoading } = useQuery({
    queryKey: ['players-discover', queryStr],
    queryFn: () => apiFetch<{ players: any[] }>(`/api/players?${queryStr}`),
  });

  const { data: squadsData } = useQuery({
    queryKey: ['my-squads-picker'],
    queryFn: () => apiFetch<{ mySquads: any[] }>('/api/squads'),
    enabled: modalMode === 'squad',
  });

  const { data: myGamesData } = useQuery({
    queryKey: ['my-games-picker'],
    queryFn: () => apiFetch<{ games: any[] }>('/api/games?scope=mine'),
    enabled: modalMode === 'game',
  });

  const dmMutation = useMutation({
    mutationFn: (targetUserId: string) =>
      apiFetch<{ conversationId: string }>('/api/chat/direct', {
        method: 'POST',
        body: JSON.stringify({ targetUserId }),
      }),
    onSuccess: (res) => navigate(`/app/chat?c=${res.conversationId}`),
    onError: (err: any) => toast(err.message, 'error'),
  });

  const addToSquadMutation = useMutation({
    mutationFn: ({ squadId, userId }: { squadId: string; userId: string }) =>
      apiFetch(`/api/squads/${squadId}/invite`, {
        method: 'POST',
        body: JSON.stringify({ userId, mode: 'ADD' }),
      }),
    onSuccess: () => {
      toast('Added player to your squad!');
      setModalMode(null);
    },
    onError: (err: any) => toast(err.message, 'error'),
  });

  const inviteToGameMutation = useMutation({
    mutationFn: ({ gameId, userId }: { gameId: string; userId: string }) =>
      apiFetch(`/api/games/${gameId}/invite`, {
        method: 'POST',
        body: JSON.stringify({ userIds: [userId] }),
      }),
    onSuccess: () => {
      toast('Game invite sent!');
      setModalMode(null);
    },
    onError: (err: any) => toast(err.message, 'error'),
  });

  const players = data?.players || [];

  const pins: PitchMapPin[] = useMemo(
    () =>
      players
        .filter((p) => p.lat !== null && p.lng !== null)
        .map((p) => ({
          id: p.id,
          kind: 'player',
          lat: p.lat,
          lng: p.lng,
          title: p.name,
          subtitle: `${p.college || p.area} · ~500m privacy pin`,
          meta: `${p.reliabilityScore}% reliable · ${p.distanceKm} km`,
          actionLabel: 'View Profile',
          onAction: () => navigate(`/app/u/${p.id}`),
        })),
    [players, navigate]
  );

  return (
    <div className="space-y-5 animate-page-enter">
      <div>
        <h1 className="font-headline text-3xl text-[var(--text)]">FIND NEARBY PLAYERS</h1>
        <p className="text-sm text-[var(--muted)]">
          Verified local athletes sorted by distance. Map pins are fuzzed by ~500m for privacy.
        </p>
      </div>

      {/* Filters */}
      <div className="pp-card p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="relative lg:col-span-2">
            <Search className="w-4 h-4 text-[var(--muted)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, college, area..."
              className="pp-input pl-9 py-2 text-xs"
            />
          </div>
          <select value={sport} onChange={(e) => setSport(e.target.value)} className="pp-input py-2 text-xs">
            <option value="All">All Sports</option>
            {SPORTS.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <select value={skill} onChange={(e) => setSkill(e.target.value)} className="pp-input py-2 text-xs">
            <option value="All">Any Skill</option>
            {SKILL_LEVELS.map((l) => <option key={l} value={l}>{l}+</option>)}
          </select>
          <input
            type="text"
            value={position}
            onChange={(e) => setPosition(e.target.value)}
            placeholder="Position (e.g. Striker)"
            className="pp-input py-2 text-xs"
          />
        </div>

        <div className="flex flex-wrap items-center gap-6 pt-2 border-t border-[var(--line)] text-xs">
          <label className="flex items-center gap-2">
            <span className="text-[var(--muted)] font-semibold">Radius: <strong className="text-[var(--lime-text)]">{maxDistance} km</strong></span>
            <input type="range" min={2} max={25} value={maxDistance} onChange={(e) => setMaxDistance(Number(e.target.value))} className="accent-[var(--lime)]" />
          </label>
          <label className="flex items-center gap-2">
            <span className="text-[var(--muted)] font-semibold">Min Reliability: <strong>{minReliability}%</strong></span>
            <input type="range" min={50} max={95} step={5} value={minReliability} onChange={(e) => setMinReliability(Number(e.target.value))} className="accent-[var(--lime)]" />
          </label>
          <label className="flex items-center gap-1.5 cursor-pointer font-semibold">
            <input type="checkbox" checked={onlineOnly} onChange={(e) => setOnlineOnly(e.target.checked)} className="accent-[var(--lime)]" />
            <span>Online now</span>
          </label>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-7 space-y-3">
          {isLoading ? (
            [1, 2, 3].map((i) => <SkeletonCard key={i} lines={3} />)
          ) : players.length === 0 ? (
            <EmptyState
              icon={<Search className="w-6 h-6" />}
              title="NO PLAYERS IN THAT RANGE"
              description="Try expanding your distance slider or lowering the reliability threshold."
            />
          ) : (
            players.map((p) => (
              <div key={p.id} className="pp-card p-4 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <Avatar name={p.name} color={p.avatarColor} size="md" isOnline={p.isOnline} />
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Link to={`/app/u/${p.id}`} className="font-headline text-lg text-[var(--text)] hover:text-[var(--lime-text)]">
                          {p.name}
                        </Link>
                        {p.campusVerified && <VerifiedBadge label="Campus Verified" />}
                      </div>
                      <p className="text-xs text-[var(--muted)]">
                        {p.college || p.area} · {p.distanceKm !== null ? `${p.distanceKm} km away` : p.area}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="font-headline text-xl text-[var(--lime-text)]">{p.reliabilityScore}%</span>
                    <p className="text-[10px] uppercase text-[var(--muted)] font-bold">Reliability</p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {(p.sports || []).map((sp: any) => (
                    <span key={sp.sport} className="px-2.5 py-1 rounded-full bg-[var(--raised)] border border-[var(--line)] text-xs">
                      <strong>{sp.sport}</strong> · {sp.level} · {sp.position}
                    </span>
                  ))}
                </div>

                <div className="flex flex-wrap gap-2 pt-2 border-t border-[var(--line)]">
                  <button
                    type="button"
                    onClick={() => {
                      setModalPlayer(p);
                      setModalMode('squad');
                    }}
                    className="pp-btn-secondary text-xs py-1.5 px-3"
                  >
                    <Shield className="w-3.5 h-3.5" /> Add to squad
                  </button>
                  <button
                    type="button"
                    onClick={() => dmMutation.mutate(p.id)}
                    className="pp-btn-secondary text-xs py-1.5 px-3"
                  >
                    <MessageSquare className="w-3.5 h-3.5" /> Message
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setModalPlayer(p);
                      setModalMode('game');
                    }}
                    className="pp-btn-primary text-xs py-1.5 px-3 ml-auto"
                  >
                    <UserPlus className="w-3.5 h-3.5" /> Invite to game
                  </button>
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

      {/* Add to Squad / Invite to Game Modal */}
      {modalMode && modalPlayer && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="pp-card max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-headline text-xl">
                {modalMode === 'squad' ? `ADD ${modalPlayer.name} TO SQUAD` : `INVITE ${modalPlayer.name} TO GAME`}
              </h3>
              <button type="button" onClick={() => setModalMode(null)}><X className="w-5 h-5" /></button>
            </div>

            {modalMode === 'squad' ? (
              (squadsData?.mySquads || []).length === 0 ? (
                <div className="text-xs text-[var(--muted)] space-y-3">
                  <p>You haven&apos;t joined or created a squad yet.</p>
                  <Link to="/app/squads" className="pp-btn-primary text-xs">Create a Squad First</Link>
                </div>
              ) : (
                <div className="space-y-2">
                  {(squadsData?.mySquads || []).map((sq) => (
                    <button
                      key={sq.id}
                      type="button"
                      onClick={() => addToSquadMutation.mutate({ squadId: sq.id, userId: modalPlayer.id })}
                      className="w-full p-3 rounded-xl bg-[var(--raised)] border border-[var(--line)] hover:border-[var(--lime)] text-left flex items-center justify-between"
                    >
                      <div>
                        <p className="font-bold text-sm">{sq.name}</p>
                        <p className="text-xs text-[var(--muted)]">{sq.sport}</p>
                      </div>
                      <span className="text-xs font-bold text-[var(--lime-text)]">Add</span>
                    </button>
                  ))}
                </div>
              )
            ) : (
              (myGamesData?.games || []).length === 0 ? (
                <div className="text-xs text-[var(--muted)] space-y-3">
                  <p>No active games hosted or joined yet.</p>
                  <Link to="/app/games/new" className="pp-btn-primary text-xs">Host a Game</Link>
                </div>
              ) : (
                <div className="space-y-2">
                  {(myGamesData?.games || []).map((g) => (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => inviteToGameMutation.mutate({ gameId: g.id, userId: modalPlayer.id })}
                      className="w-full p-3 rounded-xl bg-[var(--raised)] border border-[var(--line)] hover:border-[var(--lime)] text-left flex items-center justify-between"
                    >
                      <div>
                        <p className="font-bold text-sm">{g.title}</p>
                        <p className="text-xs text-[var(--muted)]">{g.date} · {g.startTime}</p>
                      </div>
                      <span className="text-xs font-bold text-[var(--lime-text)]">Invite</span>
                    </button>
                  ))}
                </div>
              )
            )}
          </div>
        </div>
      )}
    </div>
  );
}

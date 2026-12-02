import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, MessageSquare, Plus, UserPlus, X } from 'lucide-react';
import { apiFetch, SPORTS } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../components/Toast';
import { Avatar, EmptyState, SkeletonCard } from '../../components/UI';
import { SquadCrestSvg } from '../../components/SportArt';

const CRESTS = ['shield', 'bolt', 'wing', 'crown', 'diamond', 'torch'];

export default function SquadsPage() {
  const { id: paramId } = useParams();
  const { user } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [selectedSquadId, setSelectedSquadId] = useState<string | null>(paramId || null);
  const [createOpen, setCreateOpen] = useState(false);
  const [name, setName] = useState('');
  const [sport, setSport] = useState('Football');
  const [crest, setCrest] = useState('shield');
  const [recurringSlot, setRecurringSlot] = useState('Saturdays · 7:00 PM');
  const [description, setDescription] = useState('');
  const [showFillSuggestions, setShowFillSuggestions] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ['squads-list'],
    queryFn: () => apiFetch<{ mySquads: any[]; myInvites: any[]; discoverSquads: any[] }>('/api/squads'),
  });

  const activeId = selectedSquadId || data?.mySquads?.[0]?.id || data?.discoverSquads?.[0]?.id || null;

  const { data: detailData } = useQuery({
    queryKey: ['squad-detail', activeId],
    queryFn: () => apiFetch<{ squad: any; games: any[] }>(`/api/squads/${activeId}`),
    enabled: Boolean(activeId),
  });

  const { data: suggestionsData, refetch: fetchSuggestions } = useQuery({
    queryKey: ['squad-suggestions', activeId],
    queryFn: () => apiFetch<{ suggestions: any[] }>(`/api/squads/${activeId}/suggestions`),
    enabled: Boolean(activeId && showFillSuggestions),
  });

  const createMutation = useMutation({
    mutationFn: () =>
      apiFetch<{ squad: any }>('/api/squads', {
        method: 'POST',
        body: JSON.stringify({ name, sport, crest, recurringSlot, description }),
      }),
    onSuccess: (res) => {
      toast('Squad created! Squad Captain badge unlocked.');
      setCreateOpen(false);
      setName('');
      setSelectedSquadId(res.squad.id);
      queryClient.invalidateQueries({ queryKey: ['squads-list'] });
    },
    onError: (err: any) => toast(err.message, 'error'),
  });

  const respondMutation = useMutation({
    mutationFn: ({ squadId, accept }: { squadId: string; accept: boolean }) =>
      apiFetch(`/api/squads/${squadId}/respond`, {
        method: 'POST',
        body: JSON.stringify({ accept }),
      }),
    onSuccess: (_res, vars) => {
      toast(vars.accept ? 'Joined squad!' : 'Invite declined');
      queryClient.invalidateQueries({ queryKey: ['squads-list'] });
      queryClient.invalidateQueries({ queryKey: ['squad-detail', vars.squadId] });
    },
  });

  const inviteMutation = useMutation({
    mutationFn: ({ squadId, userId, position }: { squadId: string; userId: string; position: string }) =>
      apiFetch(`/api/squads/${squadId}/invite`, {
        method: 'POST',
        body: JSON.stringify({ userId, position, mode: 'ADD' }),
      }),
    onSuccess: () => {
      toast('Player added to squad!');
      queryClient.invalidateQueries({ queryKey: ['squad-detail', activeId] });
      queryClient.invalidateQueries({ queryKey: ['squad-suggestions', activeId] });
    },
    onError: (err: any) => toast(err.message, 'error'),
  });

  const squad = detailData?.squad;

  return (
    <div className="space-y-6 animate-page-enter">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-headline text-3xl text-[var(--text)]">SQUAD BUILDER</h1>
          <p className="text-sm text-[var(--muted)]">
            Build recurring teams, pick a crest, and auto-fill missing positions nearby.
          </p>
        </div>
        <button type="button" onClick={() => setCreateOpen(true)} className="pp-btn-primary text-xs sm:text-sm">
          <Plus className="w-4 h-4" /> Create Squad
        </button>
      </div>

      {/* Pending Invites */}
      {(data?.myInvites || []).length > 0 && (
        <div className="pp-card p-4 space-y-3 border-[var(--lime)]">
          <p className="text-xs font-bold uppercase text-[var(--lime-text)]">PENDING SQUAD INVITES</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {data!.myInvites.map((inv) => (
              <div key={inv.id} className="p-3 rounded-xl bg-[var(--raised)] flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <SquadCrestSvg crest={inv.crest} className="w-9 h-9" />
                  <div className="text-xs">
                    <p className="font-bold text-sm">{inv.name}</p>
                    <p className="text-[var(--muted)]">{inv.sport} · Captain: {inv.captain.name}</p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => respondMutation.mutate({ squadId: inv.id, accept: true })}
                    className="pp-btn-primary text-xs py-1.5 px-3"
                  >
                    <Check className="w-3.5 h-3.5" /> Accept
                  </button>
                  <button
                    type="button"
                    onClick={() => respondMutation.mutate({ squadId: inv.id, accept: false })}
                    className="pp-btn-secondary text-xs py-1.5 px-2.5"
                    aria-label="Decline"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {isLoading ? (
        <SkeletonCard lines={5} />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: My Squads & Discover */}
          <div className="lg:col-span-4 space-y-4">
            <div className="space-y-2">
              <p className="text-xs font-bold uppercase text-[var(--muted)]">MY SQUADS</p>
              {(data?.mySquads || []).length === 0 ? (
                <p className="text-xs text-[var(--muted)] pp-card p-4">No squads yet — create one to start.</p>
              ) : (
                data!.mySquads.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      setSelectedSquadId(s.id);
                      setShowFillSuggestions(false);
                    }}
                    className={`w-full pp-card p-3.5 text-left flex items-center gap-3 transition-colors ${
                      activeId === s.id ? 'border-[var(--lime)] bg-[var(--raised)]' : ''
                    }`}
                  >
                    <SquadCrestSvg crest={s.crest} className="w-10 h-10 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="font-headline text-base text-[var(--text)] truncate">{s.name}</p>
                      <p className="text-xs text-[var(--muted)]">
                        {s.sport} · {s.activeMembers.length} members · {s.points} pts
                      </p>
                    </div>
                  </button>
                ))
              )}
            </div>

            <div className="space-y-2">
              <p className="text-xs font-bold uppercase text-[var(--muted)]">CAMPUS &amp; LOCAL SQUADS</p>
              {(data?.discoverSquads || []).map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    setSelectedSquadId(s.id);
                    setShowFillSuggestions(false);
                  }}
                  className={`w-full pp-card p-3.5 text-left flex items-center gap-3 transition-colors ${
                    activeId === s.id ? 'border-[var(--lime)] bg-[var(--raised)]' : ''
                  }`}
                >
                  <SquadCrestSvg crest={s.crest} className="w-10 h-10 shrink-0" />
                  <div className="min-w-0 flex-1">
                    <p className="font-headline text-base text-[var(--text)] truncate">{s.name}</p>
                    <p className="text-xs text-[var(--muted)]">
                      {s.sport} · {s.college || 'Open'} · {s.points} pts
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Right: Squad Detail + Fill My Squad */}
          <div className="lg:col-span-8 space-y-5">
            {squad ? (
              <>
                <div className="pp-card p-6 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="flex items-center gap-4">
                      <SquadCrestSvg crest={squad.crest} className="w-14 h-14 shrink-0" />
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold uppercase text-[var(--lime-text)]">
                            {squad.sport} · {squad.college || 'Open Squad'}
                          </span>
                        </div>
                        <h2 className="font-headline text-3xl text-[var(--text)]">{squad.name}</h2>
                        <p className="text-xs text-[var(--muted)] mt-0.5">
                          Recurring: {squad.recurringSlot || 'Flexible'} · Ladder Points: {squad.points}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {squad.conversationId && (
                        <button
                          type="button"
                          onClick={() => navigate(`/app/chat?c=${squad.conversationId}`)}
                          className="pp-btn-secondary text-xs py-2 px-3"
                        >
                          <MessageSquare className="w-4 h-4" /> Squad Chat
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setShowFillSuggestions(true);
                          fetchSuggestions();
                        }}
                        className="pp-btn-primary text-xs py-2 px-3.5"
                      >
                        <UserPlus className="w-4 h-4" /> Fill My Squad
                      </button>
                    </div>
                  </div>

                  {squad.description && <p className="text-sm text-[var(--muted)]">{squad.description}</p>}

                  <div className="space-y-2 pt-2 border-t border-[var(--line)]">
                    <p className="text-xs font-bold uppercase text-[var(--muted)]">
                      ROSTER ({squad.members.length})
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {squad.members.map((m: any) => (
                        <Link
                          key={m.id}
                          to={`/app/u/${m.user.id}`}
                          className="p-3 rounded-xl bg-[var(--raised)] border border-[var(--line)] flex items-center justify-between gap-2 hover:border-[var(--lime)]"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <Avatar name={m.user.name} color={m.user.avatarColor} size="sm" />
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-[var(--text)] truncate">
                                {m.user.name} {m.role === 'CAPTAIN' ? '· Captain' : ''}
                              </p>
                              <p className="text-[11px] text-[var(--muted)] truncate">
                                {m.position} · {m.user.reliabilityScore}% reliable
                              </p>
                            </div>
                          </div>
                          {m.status === 'INVITED' && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[var(--surface)] text-[var(--amber)]">
                              Invited
                            </span>
                          )}
                        </Link>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Smart "Fill my squad" matcher */}
                {showFillSuggestions && (
                  <div className="pp-card p-6 space-y-4 border-2 border-[var(--lime)] animate-slot-pop">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="font-headline text-xl text-[var(--text)]">
                          SMART SQUAD MATCHES FOR {squad.sport.toUpperCase()}
                        </h3>
                        <p className="text-xs text-[var(--muted)]">
                          Ranked by skill proximity, distance, reliability, and schedule overlap.
                        </p>
                      </div>
                      <button type="button" onClick={() => setShowFillSuggestions(false)}>
                        <X className="w-4 h-4 text-[var(--muted)]" />
                      </button>
                    </div>

                    <div className="space-y-2.5">
                      {(suggestionsData?.suggestions || []).map((p) => (
                        <div
                          key={p.id}
                          className="p-3.5 rounded-xl bg-[var(--raised)] border border-[var(--line)] flex flex-wrap items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <Avatar name={p.name} color={p.avatarColor} size="sm" />
                            <div className="min-w-0">
                              <p className="text-sm font-bold text-[var(--text)]">
                                {p.name}{' '}
                                <span className="text-xs text-[var(--lime-text)]">({p.matchPct}% match)</span>
                              </p>
                              <p className="text-xs text-[var(--muted)]">{p.reason}</p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              inviteMutation.mutate({
                                squadId: squad.id,
                                userId: p.id,
                                position: p.recommendedPosition,
                              })
                            }
                            className="pp-btn-primary text-xs py-1.5 px-3"
                          >
                            Add to Squad
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Squad Games & Bookings History */}
                <div className="pp-card p-5 space-y-3">
                  <h3 className="font-headline text-lg text-[var(--text)]">RECENT GAMES &amp; BOOKINGS</h3>
                  {(detailData?.games || []).length === 0 ? (
                    <p className="text-xs text-[var(--muted)]">No games played together yet.</p>
                  ) : (
                    <div className="space-y-2">
                      {detailData!.games.map((g) => (
                        <Link
                          key={g.id}
                          to={`/app/games/${g.id}`}
                          className="p-3 rounded-xl bg-[var(--raised)] border border-[var(--line)] flex items-center justify-between text-xs hover:border-[var(--lime)]"
                        >
                          <span className="font-bold text-[var(--text)]">{g.title}</span>
                          <span className="text-[var(--muted)]">
                            {g.date} · {g.venue.name} · {g.status}
                          </span>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              </>
            ) : (
              <EmptyState
                icon={<UserPlus className="w-6 h-6" />}
                title="SELECT OR CREATE A SQUAD"
                description="Choose a squad on the left or build a new one."
              />
            )}
          </div>
        </div>
      )}

      {/* Create Squad Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="pp-card max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-headline text-2xl">CREATE A NEW SQUAD</h3>
              <button type="button" onClick={() => setCreateOpen(false)}><X className="w-5 h-5" /></button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold uppercase text-[var(--muted)] mb-1">Squad Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Hauz Khas Panthers"
                  className="pp-input"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase text-[var(--muted)] mb-1">Sport</label>
                  <select value={sport} onChange={(e) => setSport(e.target.value)} className="pp-input">
                    {SPORTS.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-[var(--muted)] mb-1">Weekly Slot</label>
                  <input
                    type="text"
                    value={recurringSlot}
                    onChange={(e) => setRecurringSlot(e.target.value)}
                    className="pp-input"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-[var(--muted)] mb-1.5">Choose Crest</label>
                <div className="flex gap-2">
                  {CRESTS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setCrest(c)}
                      className={`p-1.5 rounded-xl border ${crest === c ? 'border-[var(--lime)] bg-[var(--raised)]' : 'border-[var(--line)]'}`}
                    >
                      <SquadCrestSvg crest={c} className="w-8 h-8" />
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-[var(--muted)] mb-1">Bio</label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Weekend 5v5 regulars around South Delhi."
                  className="pp-input"
                />
              </div>
              <button
                type="button"
                disabled={createMutation.isPending || name.trim().length < 2}
                onClick={() => createMutation.mutate()}
                className="pp-btn-primary w-full text-sm"
              >
                {createMutation.isPending ? 'Creating...' : 'Launch Squad'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  CalendarPlus,
  Clock,
  Flag,
  MapPin,
  MessageSquare,
  Share2,
  UserPlus,
  Wallet,
  CheckCircle2,
  AlertTriangle,
  Star,
  Copy,
  X,
} from 'lucide-react';
import { apiFetch, SPORT_POSITIONS } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../components/Toast';
import { Avatar, ProgressRing, SkeletonCard, StatusBadge, VerifiedBadge } from '../../components/UI';

const STEPPER = [
  { key: 'OPEN', label: 'Open' },
  { key: 'FILLING', label: 'Filling' },
  { key: 'SQUAD_FULL', label: 'Squad Full' },
  { key: 'VENUE_CONFIRMED', label: 'Venue Confirmed' },
  { key: 'PLAYED', label: 'Played' },
];

export default function GameDetailPage() {
  const { id } = useParams();
  const { user, socket, refreshMe } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [selectedPosition, setSelectedPosition] = useState('Flex');
  const [inviteOpen, setInviteOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('');
  const [rateOpen, setRateOpen] = useState(false);
  const [countdown, setCountdown] = useState('');
  const [ratingMap, setRatingMap] = useState<
    Record<string, { skillScore: number; onTime: boolean; noShow: boolean }>
  >({});

  const { data, isLoading } = useQuery({
    queryKey: ['game-detail', id],
    queryFn: () => apiFetch<any>(`/api/games/${id}`),
    enabled: Boolean(id),
  });

  const { data: nearbyPlayersData } = useQuery({
    queryKey: ['invite-candidates'],
    queryFn: () => apiFetch<{ players: any[] }>('/api/players?maxDistance=15'),
    enabled: inviteOpen,
  });

  useEffect(() => {
    if (!socket || !id) return;
    const handler = (payload: { gameId: string }) => {
      if (payload.gameId === id) {
        queryClient.invalidateQueries({ queryKey: ['game-detail', id] });
      }
    };
    socket.on('game:updated', handler);
    return () => {
      socket.off('game:updated', handler);
    };
  }, [socket, id, queryClient]);

  useEffect(() => {
    if (!data?.game?.squadDeadline) return;
    const update = () => {
      const diff = new Date(data.game.squadDeadline).getTime() - Date.now();
      if (diff <= 0) {
        setCountdown('Deadline passed');
        return;
      }
      const hrs = Math.floor(diff / 3600000);
      const mins = Math.floor((diff % 3600000) / 60000);
      const secs = Math.floor((diff % 60000) / 1000);
      setCountdown(`${hrs}h ${mins}m ${secs}s`);
    };
    update();
    const timer = setInterval(update, 1000);
    return () => clearInterval(timer);
  }, [data?.game?.squadDeadline]);

  const joinMutation = useMutation({
    mutationFn: () =>
      apiFetch(`/api/games/${id}/join`, {
        method: 'POST',
        body: JSON.stringify({ position: selectedPosition }),
      }),
    onSuccess: (res: any) => {
      toast(
        res.gameStatus === 'VENUE_CONFIRMED'
          ? 'Squad 100% full! Venue locked & confirmed!'
          : res.status === 'WAITLIST'
            ? 'Squad full — added to waitlist'
            : 'Spot claimed! Share held safely in wallet.'
      );
      refreshMe();
      queryClient.invalidateQueries({ queryKey: ['game-detail', id] });
    },
    onError: (err: any) => toast(err.message, 'error'),
  });

  const leaveMutation = useMutation({
    mutationFn: () => apiFetch(`/api/games/${id}/leave`, { method: 'POST' }),
    onSuccess: (res: any) => {
      toast(`Left squad${res.refunded ? ` · ₹${res.refunded} refunded` : ''}`);
      refreshMe();
      queryClient.invalidateQueries({ queryKey: ['game-detail', id] });
    },
    onError: (err: any) => toast(err.message, 'error'),
  });

  const missDeadlineMutation = useMutation({
    mutationFn: () => apiFetch(`/api/games/${id}/miss-deadline`, { method: 'POST' }),
    onSuccess: (res: any) => {
      toast(`Deadline missed: game auto-cancelled & ${res.refundedCount} player(s) refunded!`, 'info');
      refreshMe();
      queryClient.invalidateQueries({ queryKey: ['game-detail', id] });
    },
    onError: (err: any) => toast(err.message, 'error'),
  });

  const markPlayedMutation = useMutation({
    mutationFn: () => apiFetch(`/api/games/${id}/mark-played`, { method: 'POST' }),
    onSuccess: () => {
      toast('Game marked played! Rate teammates to update reliability scores.');
      refreshMe();
      queryClient.invalidateQueries({ queryKey: ['game-detail', id] });
      setRateOpen(true);
    },
    onError: (err: any) => toast(err.message, 'error'),
  });

  const rateMutation = useMutation({
    mutationFn: (ratings: any[]) =>
      apiFetch(`/api/games/${id}/rate`, {
        method: 'POST',
        body: JSON.stringify({ ratings }),
      }),
    onSuccess: () => {
      toast('Ratings submitted! Reliability scores & badges updated.');
      setRateOpen(false);
      refreshMe();
      queryClient.invalidateQueries({ queryKey: ['game-detail', id] });
    },
    onError: (err: any) => toast(err.message, 'error'),
  });

  const invitePlayerMutation = useMutation({
    mutationFn: (userId: string) =>
      apiFetch(`/api/games/${id}/invite`, {
        method: 'POST',
        body: JSON.stringify({ userIds: [userId] }),
      }),
    onSuccess: () => toast('Invite sent!'),
    onError: (err: any) => toast(err.message, 'error'),
  });

  const reportMutation = useMutation({
    mutationFn: () =>
      apiFetch(`/api/games/${id}/report`, {
        method: 'POST',
        body: JSON.stringify({ reason: reportReason }),
      }),
    onSuccess: () => {
      toast('Issue reported to Pitch Pals safety desk');
      setReportOpen(false);
      setReportReason('');
    },
    onError: (err: any) => toast(err.message, 'error'),
  });

  if (isLoading || !data?.game) {
    return (
      <div className="space-y-4">
        <SkeletonCard lines={4} />
        <SkeletonCard lines={6} />
      </div>
    );
  }

  const game = data.game;
  const joinedRoster: any[] = data.joinedRoster || [];
  const waitlistRoster: any[] = data.waitlistRoster || [];
  const alreadyRated = new Set<string>(data.alreadyRatedUserIds || []);
  const activeStepIdx = STEPPER.findIndex((s) => s.key === game.status);
  const posChoices = SPORT_POSITIONS[game.sport] || ['Flex'];
  const openSlotsCount = Math.max(0, game.playersNeeded - joinedRoster.length);
  const rateableTeammates = joinedRoster.filter((p) => p.userId !== user?.id && !alreadyRated.has(p.userId));

  const submitRatings = () => {
    const payload = rateableTeammates.map((p) => {
      const entry = ratingMap[p.userId] || { skillScore: 5, onTime: true, noShow: false };
      return { toUserId: p.userId, ...entry };
    });
    if (payload.length === 0) return;
    rateMutation.mutate(payload);
  };

  return (
    <div className="space-y-6 animate-page-enter">
      {/* Header Card */}
      <div className="pp-card p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-extrabold uppercase px-2.5 py-0.5 rounded bg-[var(--raised)] text-[var(--lime-text)] border border-[var(--line)]">
                {game.sport}
              </span>
              <StatusBadge status={game.status} />
              <span className="text-xs font-bold text-[var(--lime-text)]">{game.matchPct}% Match</span>
            </div>
            <h1 className="font-headline text-3xl sm:text-4xl text-[var(--text)]">{game.title}</h1>
            <p className="text-sm text-[var(--muted)] flex flex-wrap items-center gap-3">
              <span>{game.date} · {game.startTime}–{game.endTime}</span>
              <Link to={`/app/venues/${game.venue.id}`} className="inline-flex items-center gap-1 text-[var(--text)] hover:text-[var(--lime-text)] font-semibold">
                <MapPin className="w-3.5 h-3.5 text-[var(--lime-text)]" /> {game.venue.name} ({game.distanceKm} km)
              </Link>
              <span>Skill: {game.skillMin}–{game.skillMax}</span>
            </p>
          </div>

          <ProgressRing
            value={game.joinedCount}
            max={game.playersNeeded}
            size={76}
            label={`${game.joinedCount}/${game.playersNeeded}`}
            sublabel="squad filled"
          />
        </div>

        {/* Status Stepper */}
        {game.status === 'CANCELLED' ? (
          <div className="p-4 rounded-xl bg-[color-mix(in_srgb,var(--red)_14%,transparent)] border border-[var(--red)] flex items-center gap-3 text-sm">
            <AlertTriangle className="w-5 h-5 text-[var(--red)] shrink-0" />
            <div>
              <p className="font-bold text-[var(--red)]">GAME AUTO-CANCELLED · SQUAD DEADLINE MISSED</p>
              <p className="text-xs text-[var(--muted)]">
                All held player shares (₹{game.costPerHead}/player) were automatically refunded to wallets.
              </p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-5 gap-2">
            {STEPPER.map((st, idx) => {
              const reached = activeStepIdx >= idx;
              return (
                <div
                  key={st.key}
                  className={`p-2 rounded-xl border text-center text-[11px] font-bold transition-colors ${
                    reached
                      ? 'bg-[var(--raised)] border-[var(--lime)] text-[var(--lime-text)]'
                      : 'border-[var(--line)] text-[var(--muted)]'
                  }`}
                >
                  {st.label}
                </div>
              );
            })}
          </div>
        )}

        {/* Split-and-hold & Deadline Row */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2 border-t border-[var(--line)]">
          <div className="p-3 rounded-xl bg-[var(--raised)] border border-[var(--line)] flex items-center gap-3">
            <Wallet className="w-5 h-5 text-[var(--lime-text)] shrink-0" />
            <div className="text-xs">
              <p className="font-bold text-[var(--text)]">₹{game.costPerHead} per player (Total ₹{game.totalCost})</p>
              <p className="text-[var(--muted)]">
                Hold status: <strong className="text-[var(--text)]">{game.myParticipant?.paymentStatus || 'HELD UNTIL FULL'}</strong>
              </p>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-[var(--raised)] border border-[var(--line)] flex items-center gap-3">
            <Clock className="w-5 h-5 text-[var(--amber)] shrink-0" />
            <div className="text-xs">
              <p className="font-bold text-[var(--text)]">Squad Fill Countdown</p>
              <p className="text-[var(--muted)]">{countdown || 'Active'}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2">
            {!['PLAYED', 'CANCELLED'].includes(game.status) && (
              game.isJoined ? (
                <button
                  type="button"
                  onClick={() => leaveMutation.mutate()}
                  disabled={leaveMutation.isPending}
                  className="pp-btn-secondary text-xs"
                >
                  Leave &amp; Refund
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <select
                    value={selectedPosition}
                    onChange={(e) => setSelectedPosition(e.target.value)}
                    className="pp-input py-2 text-xs w-32"
                    aria-label="Choose position"
                  >
                    {posChoices.map((p) => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => joinMutation.mutate()}
                    disabled={joinMutation.isPending}
                    className="pp-btn-primary text-xs"
                  >
                    {game.spotsLeft > 0 ? `Join Squad (₹${game.costPerHead})` : 'Join Waitlist'}
                  </button>
                </div>
              )
            )}
          </div>
        </div>

        {/* Utility Actions */}
        <div className="flex flex-wrap items-center gap-2.5">
          {game.conversationId && (
            <button
              type="button"
              onClick={() => navigate(`/app/chat?c=${game.conversationId}`)}
              className="pp-btn-secondary text-xs py-2 px-3"
            >
              <MessageSquare className="w-3.5 h-3.5" /> Open Game Chat
            </button>
          )}
          <button
            type="button"
            onClick={() => setInviteOpen(true)}
            className="pp-btn-secondary text-xs py-2 px-3"
          >
            <UserPlus className="w-3.5 h-3.5" /> Invite Friends
          </button>
          <a
            href={`/api/games/${game.id}/ics`}
            className="pp-btn-secondary text-xs py-2 px-3"
          >
            <CalendarPlus className="w-3.5 h-3.5" /> Add to Calendar (.ics)
          </a>
          <button
            type="button"
            onClick={() => setReportOpen(true)}
            className="pp-btn-secondary text-xs py-2 px-3 ml-auto"
          >
            <Flag className="w-3.5 h-3.5" /> Report Issue
          </button>
        </div>
      </div>

      {/* Presentation Demo Actions */}
      {!['PLAYED', 'CANCELLED'].includes(game.status) && (
        <div className="pp-card p-4 border-dashed border-[var(--amber)] flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs">
            <p className="font-bold uppercase text-[var(--amber)]">DEMO SIMULATION CONTROLS</p>
            <p className="text-[var(--muted)]">
              Test post-game teammate ratings or missed-deadline auto-refund live.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => markPlayedMutation.mutate()}
              disabled={markPlayedMutation.isPending}
              className="pp-btn-primary text-xs py-2 px-3"
            >
              <CheckCircle2 className="w-3.5 h-3.5" /> Mark as Played
            </button>
            <button
              type="button"
              onClick={() => missDeadlineMutation.mutate()}
              disabled={missDeadlineMutation.isPending}
              className="pp-btn-secondary text-xs py-2 px-3 text-[var(--red)]"
            >
              Simulate Missed Deadline (Auto-Refund)
            </button>
          </div>
        </div>
      )}

      {/* Post-Game Rating Callout */}
      {data.canRate && rateableTeammates.length > 0 && (
        <div className="pp-card p-5 border-2 border-[var(--lime)] flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="font-headline text-lg text-[var(--text)]">RATE YOUR SQUADMATES</p>
            <p className="text-xs text-[var(--muted)]">
              Confirm who showed up on time to update reliability scores and award badges.
            </p>
          </div>
          <button type="button" onClick={() => setRateOpen(true)} className="pp-btn-primary text-xs">
            <Star className="w-4 h-4" /> Rate {rateableTeammates.length} Teammate(s)
          </button>
        </div>
      )}

      {/* Roster Grid */}
      <div className="pp-card p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-headline text-2xl text-[var(--text)]">
            SQUAD ROSTER ({joinedRoster.length}/{game.playersNeeded})
          </h2>
          {game.notes && <p className="text-xs text-[var(--muted)] hidden md:block">{game.notes}</p>}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {joinedRoster.map((p) => (
            <Link
              key={p.id}
              to={`/app/u/${p.userId}`}
              className="p-3.5 rounded-xl bg-[var(--raised)] border border-[var(--line)] flex items-center justify-between gap-3 hover:border-[var(--lime)] animate-slot-pop"
            >
              <div className="flex items-center gap-3 min-w-0">
                <Avatar name={p.name} color={p.avatarColor} size="sm" />
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[var(--text)] truncate flex items-center gap-1.5">
                    {p.name}
                    {p.campusVerified && <VerifiedBadge label="Verified" />}
                  </p>
                  <p className="text-xs text-[var(--muted)]">
                    {p.position} · {p.reliabilityScore}% reliable
                  </p>
                </div>
              </div>
              <StatusBadge status={p.paymentStatus} />
            </Link>
          ))}

          {Array.from({ length: openSlotsCount }).map((_, idx) => (
            <div
              key={`open-${idx}`}
              className="p-3.5 rounded-xl border border-dashed border-[var(--line)] flex items-center justify-between text-xs text-[var(--muted)]"
            >
              <span>Open Slot #{joinedRoster.length + idx + 1}</span>
              <span className="font-semibold">
                {game.positions?.[joinedRoster.length + idx] || 'Flex'}
              </span>
            </div>
          ))}
        </div>

        {waitlistRoster.length > 0 && (
          <div className="pt-4 border-t border-[var(--line)] space-y-2">
            <p className="text-xs font-bold uppercase text-[var(--amber)]">
              Waitlist ({waitlistRoster.length})
            </p>
            <div className="flex flex-wrap gap-2">
              {waitlistRoster.map((w) => (
                <span key={w.id} className="px-3 py-1 rounded-full bg-[var(--raised)] border border-[var(--line)] text-xs">
                  {w.name} ({w.position})
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Invite Modal */}
      {inviteOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="pp-card max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-headline text-xl">INVITE PLAYERS</h3>
              <button type="button" onClick={() => setInviteOpen(false)}><X className="w-5 h-5" /></button>
            </div>
            <div className="flex gap-2">
              <input readOnly value={window.location.href} className="pp-input text-xs" />
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(window.location.href);
                  toast('Game invite link copied!');
                }}
                className="pp-btn-secondary text-xs px-3"
              >
                <Copy className="w-4 h-4" />
              </button>
            </div>
            <div className="max-h-60 overflow-y-auto space-y-2">
              {(nearbyPlayersData?.players || []).slice(0, 8).map((p) => (
                <div key={p.id} className="flex items-center justify-between p-2.5 rounded-xl bg-[var(--raised)]">
                  <div className="flex items-center gap-2.5">
                    <Avatar name={p.name} color={p.avatarColor} size="xs" />
                    <div className="text-xs">
                      <p className="font-bold text-[var(--text)]">{p.name}</p>
                      <p className="text-[var(--muted)]">{p.distanceKm} km · {p.reliabilityScore}% rel.</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => invitePlayerMutation.mutate(p.id)}
                    className="pp-btn-primary text-xs py-1 px-3"
                  >
                    Invite
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Report Modal */}
      {reportOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="pp-card max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-headline text-xl">REPORT AN ISSUE</h3>
              <button type="button" onClick={() => setReportOpen(false)}><X className="w-5 h-5" /></button>
            </div>
            <textarea
              rows={3}
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              placeholder="Describe the no-show, venue issue, or conduct concern..."
              className="pp-input text-sm"
            />
            <button
              type="button"
              onClick={() => reportMutation.mutate()}
              disabled={reportMutation.isPending}
              className="pp-btn-primary w-full text-sm"
            >
              Submit Report
            </button>
          </div>
        </div>
      )}

      {/* Rate Teammates Modal */}
      {rateOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="pp-card max-w-lg w-full p-6 space-y-4 max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="font-headline text-xl">POST-GAME TEAMMATE RATINGS</h3>
              <button type="button" onClick={() => setRateOpen(false)}><X className="w-5 h-5" /></button>
            </div>
            <p className="text-xs text-[var(--muted)]">
              Skill ratings and on-time check-ins directly update each player&apos;s Reliability Score.
            </p>
            <div className="space-y-3">
              {rateableTeammates.map((p) => {
                const val = ratingMap[p.userId] || { skillScore: 5, onTime: true, noShow: false };
                return (
                  <div key={p.userId} className="p-3.5 rounded-xl bg-[var(--raised)] border border-[var(--line)] space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-sm">{p.name}</span>
                      <span className="text-xs text-[var(--muted)]">Current reliability: {p.reliabilityScore}%</span>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-1">
                        <span className="text-[var(--muted)] mr-1">Skill:</span>
                        {[1, 2, 3, 4, 5].map((num) => (
                          <button
                            key={num}
                            type="button"
                            onClick={() =>
                              setRatingMap((m) => ({ ...m, [p.userId]: { ...val, skillScore: num } }))
                            }
                            className={`w-7 h-7 rounded-lg font-bold border ${
                              val.skillScore >= num
                                ? 'bg-[var(--lime)] text-[var(--lime-ink)] border-[var(--lime)]'
                                : 'border-[var(--line)] text-[var(--muted)]'
                            }`}
                          >
                            {num}
                          </button>
                        ))}
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setRatingMap((m) => ({
                              ...m,
                              [p.userId]: { ...val, onTime: true, noShow: false },
                            }))
                          }
                          className={`px-2.5 py-1 rounded-lg border font-semibold ${
                            val.onTime && !val.noShow
                              ? 'bg-[var(--lime)] text-[var(--lime-ink)] border-[var(--lime)]'
                              : 'border-[var(--line)] text-[var(--muted)]'
                          }`}
                        >
                          On time
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setRatingMap((m) => ({
                              ...m,
                              [p.userId]: { ...val, onTime: false, noShow: true },
                            }))
                          }
                          className={`px-2.5 py-1 rounded-lg border font-semibold ${
                            val.noShow
                              ? 'bg-[var(--red)] text-white border-[var(--red)]'
                              : 'border-[var(--line)] text-[var(--muted)]'
                          }`}
                        >
                          No-show
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
            <button
              type="button"
              onClick={submitRatings}
              disabled={rateMutation.isPending || rateableTeammates.length === 0}
              className="pp-btn-primary w-full text-sm"
            >
              {rateMutation.isPending ? 'Updating scores...' : 'Submit All Ratings'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

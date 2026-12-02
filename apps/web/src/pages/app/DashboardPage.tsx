import React from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  PlusCircle,
  Users,
  MapPin,
  ArrowRight,
  Calendar,
  Check,
  X,
  MessageSquare,
  Award,
} from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../components/Toast';
import { ProgressRing, ReliabilityRing, SkeletonCard, StatusBadge } from '../../components/UI';
import { SquadCrestSvg } from '../../components/SportArt';

export default function DashboardPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['player-dashboard'],
    queryFn: () => apiFetch<any>('/api/games/dashboard'),
  });

  const respondInvite = useMutation({
    mutationFn: ({ squadId, accept }: { squadId: string; accept: boolean }) =>
      apiFetch(`/api/squads/${squadId}/respond`, {
        method: 'POST',
        body: JSON.stringify({ accept }),
      }),
    onSuccess: (_res, vars) => {
      toast(vars.accept ? 'Squad invite accepted!' : 'Invite declined');
      queryClient.invalidateQueries({ queryKey: ['player-dashboard'] });
      queryClient.invalidateQueries({ queryKey: ['squads-list'] });
    },
    onError: (err: any) => toast(err.message, 'error'),
  });

  if (!user) return null;

  return (
    <div className="space-y-6 animate-page-enter">
      {/* Greeting & Quick Actions */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-[var(--lime-text)]">
            {user.area} · {user.college || 'OPEN COMMUNITY'}
          </p>
          <h1 className="font-headline text-3xl sm:text-4xl text-[var(--text)] mt-1">
            GAME ON, {user.name.split(' ')[0].toUpperCase()}
          </h1>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link to="/app/games/new" className="pp-btn-primary text-xs sm:text-sm">
            <PlusCircle className="w-4 h-4" /> Create Game
          </Link>
          <Link to="/app/players" className="pp-btn-secondary text-xs sm:text-sm">
            <Users className="w-4 h-4" /> Find Players
          </Link>
          <Link to="/app/venues" className="pp-btn-secondary text-xs sm:text-sm">
            <MapPin className="w-4 h-4" /> Find Turf
          </Link>
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <SkeletonCard lines={4} />
          <SkeletonCard lines={4} />
          <SkeletonCard lines={4} />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Your Next Game */}
            <div className="lg:col-span-7 pp-card p-6 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-[var(--lime-text)]">
                  YOUR NEXT GAME
                </span>
                {data?.nextGame && <StatusBadge status={data.nextGame.status} />}
              </div>

              {data?.nextGame ? (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <h2 className="font-headline text-2xl text-[var(--text)]">{data.nextGame.title}</h2>
                      <p className="text-sm text-[var(--muted)] mt-1 flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-[var(--lime-text)]" />
                        {data.nextGame.date} · {data.nextGame.startTime}–{data.nextGame.endTime} ·{' '}
                        {data.nextGame.venue.name} ({data.nextGame.distanceKm} km)
                      </p>
                    </div>
                    <ProgressRing
                      value={data.nextGame.joinedCount}
                      max={data.nextGame.playersNeeded}
                      sublabel="squad filled"
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[var(--line)]">
                    <span className="text-xs text-[var(--muted)]">
                      Per player: <strong className="text-[var(--text)]">₹{data.nextGame.costPerHead}</strong> ·
                      Payment: <strong className="text-[var(--lime-text)]">{data.nextGame.myParticipant?.paymentStatus}</strong>
                    </span>
                    <div className="flex gap-2">
                      {data.nextGame.conversationId && (
                        <Link
                          to={`/app/chat?c=${data.nextGame.conversationId}`}
                          className="pp-btn-secondary text-xs py-2 px-3"
                        >
                          <MessageSquare className="w-3.5 h-3.5" /> Game Chat
                        </Link>
                      )}
                      <Link to={`/app/games/${data.nextGame.id}`} className="pp-btn-primary text-xs py-2 px-4">
                        Manage Squad <ArrowRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="py-4 space-y-3">
                  <p className="text-sm text-[var(--muted)]">
                    No upcoming games locked in yet. Join an open match below or start one at a nearby turf.
                  </p>
                  <Link to="/app/games" className="pp-btn-primary text-xs">
                    Browse Open Games <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              )}
            </div>

            {/* Reliability Ring & Badges */}
            <div className="lg:col-span-5 pp-card p-6 flex flex-col justify-between gap-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">
                    RELIABILITY SCORE
                  </span>
                  <h2 className="font-headline text-xl text-[var(--text)] mt-0.5">SHOW-UP TRUST</h2>
                </div>
                <Link to="/app/profile" className="text-xs font-bold text-[var(--lime-text)] hover:underline">
                  Full Profile →
                </Link>
              </div>

              <div className="flex items-center gap-5">
                <ReliabilityRing score={user.reliabilityScore} size={82} />
                <div className="space-y-1 text-xs text-[var(--muted)]">
                  <p>
                    <strong className="text-[var(--text)]">{user.gamesPlayed}</strong> games played
                  </p>
                  <p>
                    <strong className="text-[var(--text)]">{user.onTimeCount}</strong> on-time arrivals
                  </p>
                  <p>
                    <strong className="text-[var(--text)]">{user.noShowCount}</strong> no-shows
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5 pt-2 border-t border-[var(--line)]">
                {(user.badges || []).slice(0, 4).map((b: string) => (
                  <span
                    key={b}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[var(--raised)] border border-[var(--line)]"
                  >
                    <Award className="w-3 h-3 text-[var(--lime-text)]" /> {b}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Squad Invites (if any) */}
          {data?.squadInvites?.length > 0 && (
            <section className="space-y-3">
              <h2 className="font-headline text-xl text-[var(--text)]">PENDING SQUAD INVITES</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {data.squadInvites.map((inv: any) => (
                  <div key={inv.id} className="pp-card p-4 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <SquadCrestSvg crest={inv.crest} className="w-10 h-10 shrink-0" />
                      <div>
                        <p className="font-bold text-sm text-[var(--text)]">{inv.squadName}</p>
                        <p className="text-xs text-[var(--muted)]">
                          {inv.sport} · Invited by {inv.captainName} as {inv.position}
                        </p>
                      </div>
                    </div>
                    <div className="flex gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => respondInvite.mutate({ squadId: inv.squadId, accept: true })}
                        className="pp-btn-primary text-xs py-1.5 px-3"
                      >
                        <Check className="w-3.5 h-3.5" /> Accept
                      </button>
                      <button
                        type="button"
                        onClick={() => respondInvite.mutate({ squadId: inv.squadId, accept: false })}
                        className="pp-btn-secondary text-xs py-1.5 px-2.5"
                        aria-label="Decline invite"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Games That Need You */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-2xl text-[var(--text)]">GAMES THAT NEED YOU NEARBY</h2>
              <Link to="/app/games" className="text-xs font-bold text-[var(--lime-text)] hover:underline">
                View all &amp; map →
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {(data?.recommendedGames || []).map((g: any) => (
                <Link
                  key={g.id}
                  to={`/app/games/${g.id}`}
                  className="pp-card p-5 space-y-3 hover:border-[var(--lime)] transition-colors block"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold uppercase text-[var(--lime-text)]">
                      {g.sport} · {g.matchPct}% MATCH
                    </span>
                    <StatusBadge status={g.status} />
                  </div>
                  <div>
                    <h3 className="font-headline text-lg text-[var(--text)]">{g.title}</h3>
                    <p className="text-xs text-[var(--muted)] mt-1">
                      {g.date} · {g.startTime} · {g.venue.area} ({g.distanceKm} km)
                    </p>
                  </div>
                  <div className="flex items-center justify-between pt-2 border-t border-[var(--line)] text-xs">
                    <span className="font-bold text-[var(--text)]">
                      {g.joinedCount}/{g.playersNeeded} joined ({g.spotsLeft} left)
                    </span>
                    <span className="font-extrabold text-[var(--lime-text)]">₹{g.costPerHead}/head</span>
                  </div>
                </Link>
              ))}
            </div>
          </section>

          {/* Recent Activity */}
          <section className="pp-card p-5 space-y-3">
            <h2 className="font-headline text-lg text-[var(--text)]">RECENT ACTIVITY</h2>
            <div className="divide-y divide-[var(--line)]">
              {(data?.recentTransactions || []).map((t: any) => (
                <div key={t.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                  <div>
                    <p className="font-semibold text-[var(--text)]">{t.description}</p>
                    <p className="text-[var(--muted)]">{new Date(t.createdAt).toLocaleString()}</p>
                  </div>
                  <span
                    className={`font-extrabold ${
                      t.type === 'TOPUP' || t.type === 'REFUND' ? 'text-[var(--lime-text)]' : 'text-[var(--text)]'
                    }`}
                  >
                    {t.type === 'TOPUP' || t.type === 'REFUND' ? '+' : '-'}₹{t.amount}
                  </span>
                </div>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}

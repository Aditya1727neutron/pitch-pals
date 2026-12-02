import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Award, CheckCircle2, Crown, Edit3, GraduationCap, MessageSquare, X } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../components/Toast';
import { Avatar, ReliabilityRing, SkeletonCard, StatusBadge, VerifiedBadge } from '../../components/UI';

export default function ProfilePage() {
  const { id: paramId } = useParams();
  const { user, refreshMe } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const targetId = paramId || user?.id;
  const isSelf = !paramId || paramId === user?.id;

  const [editOpen, setEditOpen] = useState(false);
  const [verifyOpen, setVerifyOpen] = useState(false);
  const [collegeEmail, setCollegeEmail] = useState('');
  const [editName, setEditName] = useState(user?.name || '');
  const [editBio, setEditBio] = useState(user?.bio || '');
  const [editCollege, setEditCollege] = useState(user?.college || '');

  const { data, isLoading } = useQuery({
    queryKey: ['player-profile', targetId],
    queryFn: () => apiFetch<any>(`/api/players/${targetId}`),
    enabled: Boolean(targetId),
  });

  const editMutation = useMutation({
    mutationFn: () =>
      apiFetch('/api/auth/me', {
        method: 'PATCH',
        body: JSON.stringify({ name: editName, bio: editBio, college: editCollege }),
      }),
    onSuccess: () => {
      toast('Profile updated!');
      setEditOpen(false);
      refreshMe();
      queryClient.invalidateQueries({ queryKey: ['player-profile', targetId] });
    },
    onError: (err: any) => toast(err.message, 'error'),
  });

  const verifyMutation = useMutation({
    mutationFn: () =>
      apiFetch('/api/auth/me', {
        method: 'PATCH',
        body: JSON.stringify({ verifyCollegeEmail: collegeEmail }),
      }),
    onSuccess: () => {
      toast('Campus verified! Badge unlocked.');
      setVerifyOpen(false);
      setCollegeEmail('');
      refreshMe();
      queryClient.invalidateQueries({ queryKey: ['player-profile', targetId] });
    },
    onError: (err: any) => toast(err.message, 'error'),
  });

  if (isLoading || !data?.player) {
    return (
      <div className="space-y-4">
        <SkeletonCard lines={4} />
        <SkeletonCard lines={4} />
      </div>
    );
  }

  const p = data.player;

  return (
    <div className="max-w-5xl mx-auto space-y-6 animate-page-enter">
      {/* Header Card */}
      <div className="pp-card p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex items-start gap-4">
          <Avatar name={p.name} color={p.avatarColor} size="xl" isOnline={p.isOnline} />
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-headline text-3xl text-[var(--text)]">{p.name}</h1>
              {p.campusVerified && <VerifiedBadge label="Campus Verified" />}
              {p.isPremium && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-[var(--lime)] text-[var(--lime-ink)]">
                  <Crown className="w-3.5 h-3.5" /> PRO
                </span>
              )}
            </div>
            <p className="text-sm text-[var(--muted)]">
              {p.college || 'Independent Player'} · {p.area}
              {p.distanceKm !== null && !isSelf ? ` (${p.distanceKm} km away)` : ''}
            </p>
            {p.bio && <p className="text-sm text-[var(--text)] max-w-xl">{p.bio}</p>}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <ReliabilityRing score={p.reliabilityScore} size={80} />
          {isSelf ? (
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={() => {
                  setEditName(p.name);
                  setEditBio(p.bio || '');
                  setEditCollege(p.college || '');
                  setEditOpen(true);
                }}
                className="pp-btn-secondary text-xs py-2 px-3"
              >
                <Edit3 className="w-3.5 h-3.5" /> Edit Profile
              </button>
              {!p.campusVerified && (
                <button
                  type="button"
                  onClick={() => setVerifyOpen(true)}
                  className="pp-btn-primary text-xs py-2 px-3"
                >
                  <GraduationCap className="w-3.5 h-3.5" /> Verify Campus Email
                </button>
              )}
            </div>
          ) : (
            <Link to="/app/players" className="pp-btn-secondary text-xs">
              <MessageSquare className="w-3.5 h-3.5" /> Back to Players
            </Link>
          )}
        </div>
      </div>

      {/* Stats + Sports + Badges */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="pp-card p-5 space-y-2">
          <p className="text-xs font-bold uppercase text-[var(--muted)]">CAREER STATS</p>
          <div className="grid grid-cols-3 gap-2 pt-1 text-center">
            <div className="p-2.5 rounded-xl bg-[var(--raised)]">
              <p className="font-headline text-2xl text-[var(--lime-text)]">{p.gamesPlayed}</p>
              <p className="text-[11px] text-[var(--muted)]">Games</p>
            </div>
            <div className="p-2.5 rounded-xl bg-[var(--raised)]">
              <p className="font-headline text-2xl text-[var(--text)]">{p.onTimeCount}</p>
              <p className="text-[11px] text-[var(--muted)]">On-time</p>
            </div>
            <div className="p-2.5 rounded-xl bg-[var(--raised)]">
              <p className="font-headline text-2xl text-[var(--amber)]">{p.ratingAvg}★</p>
              <p className="text-[11px] text-[var(--muted)]">Skill avg</p>
            </div>
          </div>
        </div>

        <div className="pp-card p-5 space-y-2.5">
          <p className="text-xs font-bold uppercase text-[var(--muted)]">VERIFIED SPORTS</p>
          <div className="space-y-2">
            {(p.sports || []).map((s: any) => (
              <div key={s.sport} className="flex items-center justify-between text-xs p-2 rounded-lg bg-[var(--raised)]">
                <span className="font-bold text-[var(--text)]">{s.sport}</span>
                <span className="text-[var(--lime-text)] font-semibold">
                  {s.level} · {s.position}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="pp-card p-5 space-y-2.5">
          <p className="text-xs font-bold uppercase text-[var(--muted)]">EARNED BADGES</p>
          <div className="flex flex-wrap gap-2">
            {(p.badges || []).map((b: string) => (
              <span key={b} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[var(--raised)] border border-[var(--line)] text-xs font-semibold">
                <Award className="w-3.5 h-3.5 text-[var(--lime-text)]" /> {b}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Ratings Received & Recent Games */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="pp-card p-5 space-y-3">
          <h2 className="font-headline text-xl text-[var(--text)]">RECENT GAME HISTORY</h2>
          {(data.recentGames || []).length === 0 ? (
            <p className="text-xs text-[var(--muted)]">No completed or joined games yet.</p>
          ) : (
            <div className="space-y-2">
              {data.recentGames.map((g: any) => (
                <Link
                  key={g.id}
                  to={`/app/games/${g.id}`}
                  className="p-3 rounded-xl bg-[var(--raised)] border border-[var(--line)] flex items-center justify-between text-xs hover:border-[var(--lime)]"
                >
                  <div>
                    <p className="font-bold text-[var(--text)]">{g.title}</p>
                    <p className="text-[var(--muted)]">{g.date} · {g.venueName} · {g.position}</p>
                  </div>
                  <StatusBadge status={g.status} />
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="pp-card p-5 space-y-3">
          <h2 className="font-headline text-xl text-[var(--text)]">PEER RATINGS RECEIVED</h2>
          {(data.ratings || []).length === 0 ? (
            <p className="text-xs text-[var(--muted)]">Peer ratings appear after games are marked played.</p>
          ) : (
            <div className="space-y-2">
              {data.ratings.map((r: any) => (
                <div key={r.id} className="p-3 rounded-xl bg-[var(--raised)] border border-[var(--line)] text-xs space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-[var(--text)]">{r.fromUser.name}</span>
                    <span className="text-[var(--lime-text)] font-bold">
                      Skill {r.skillScore}/5 · {r.onTime ? 'On Time' : 'Late / No-Show'}
                    </span>
                  </div>
                  <p className="text-[var(--muted)]">Game: {r.game.title}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Edit Modal */}
      {editOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="pp-card max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-headline text-xl">EDIT PROFILE</h3>
              <button type="button" onClick={() => setEditOpen(false)}><X className="w-5 h-5" /></button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold uppercase text-[var(--muted)] mb-1">Full Name</label>
                <input value={editName} onChange={(e) => setEditName(e.target.value)} className="pp-input" />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-[var(--muted)] mb-1">College / Workplace</label>
                <input value={editCollege} onChange={(e) => setEditCollege(e.target.value)} className="pp-input" />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase text-[var(--muted)] mb-1">Bio</label>
                <textarea rows={3} value={editBio} onChange={(e) => setEditBio(e.target.value)} className="pp-input" />
              </div>
              <button type="button" onClick={() => editMutation.mutate()} className="pp-btn-primary w-full text-sm">
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Campus Verify Modal */}
      {verifyOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="pp-card max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-headline text-xl">VERIFY CAMPUS EMAIL</h3>
              <button type="button" onClick={() => setVerifyOpen(false)}><X className="w-5 h-5" /></button>
            </div>
            <p className="text-xs text-[var(--muted)]">
              Mock verification: enter any university email ending in <code>.ac.in</code>, <code>.edu.in</code>, or <code>.edu</code> to unlock your Campus Verified badge instantly.
            </p>
            <input
              type="email"
              value={collegeEmail}
              onChange={(e) => setCollegeEmail(e.target.value)}
              placeholder="name@iitd.ac.in"
              className="pp-input"
            />
            <button
              type="button"
              onClick={() => verifyMutation.mutate()}
              disabled={verifyMutation.isPending}
              className="pp-btn-primary w-full text-sm"
            >
              <CheckCircle2 className="w-4 h-4" /> Verify Campus Status
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

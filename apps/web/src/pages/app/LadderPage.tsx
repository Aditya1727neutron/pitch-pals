import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Trophy, GraduationCap } from 'lucide-react';
import { apiFetch, SPORTS } from '../../lib/api';
import { SkeletonCard } from '../../components/UI';
import { SquadCrestSvg } from '../../components/SportArt';

export default function LadderPage() {
  const [sport, setSport] = useState('All');

  const { data, isLoading } = useQuery({
    queryKey: ['campus-ladder', sport],
    queryFn: () => apiFetch<{ myCollege: string | null; colleges: any[]; squads: any[] }>(`/api/ladder?sport=${sport}`),
  });

  return (
    <div className="space-y-6 animate-page-enter">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-[var(--lime-text)]">
            INTER-COLLEGE RANKINGS
          </span>
          <h1 className="font-headline text-3xl text-[var(--text)] mt-1">CAMPUS &amp; SQUAD LADDER</h1>
        </div>
        <select value={sport} onChange={(e) => setSport(e.target.value)} className="pp-input w-48 py-2 text-xs">
          <option value="All">All Sports</option>
          {SPORTS.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      {isLoading ? (
        <SkeletonCard lines={6} />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* College Standings */}
          <div className="lg:col-span-6 pp-card overflow-hidden">
            <div className="p-5 border-b border-[var(--line)] flex items-center gap-2">
              <GraduationCap className="w-5 h-5 text-[var(--lime-text)]" />
              <h2 className="font-headline text-xl text-[var(--text)]">COLLEGE LEADERBOARD</h2>
            </div>
            <div className="divide-y divide-[var(--line)]">
              {(data?.colleges || []).map((c) => (
                <div
                  key={c.college}
                  className={`p-4 flex items-center justify-between gap-3 ${
                    c.isMyCollege ? 'bg-[var(--raised)] border-l-4 border-l-[var(--lime)]' : ''
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="font-headline text-xl w-7 text-center text-[var(--lime-text)]">
                      #{c.rank}
                    </span>
                    <div>
                      <p className="font-bold text-sm text-[var(--text)]">
                        {c.college}{' '}
                        {c.isMyCollege && (
                          <span className="ml-1 text-[10px] px-2 py-0.5 rounded bg-[var(--lime)] text-[var(--lime-ink)] font-extrabold">
                            YOUR CAMPUS
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-[var(--muted)]">
                        {c.playersCount} players · {c.squadsCount} squads · {c.avgReliability}% avg rel.
                      </p>
                    </div>
                  </div>
                  <span className="font-headline text-xl text-[var(--text)]">{c.totalPoints} pts</span>
                </div>
              ))}
            </div>
          </div>

          {/* Squad Standings */}
          <div className="lg:col-span-6 pp-card overflow-hidden">
            <div className="p-5 border-b border-[var(--line)] flex items-center gap-2">
              <Trophy className="w-5 h-5 text-[var(--amber)]" />
              <h2 className="font-headline text-xl text-[var(--text)]">TOP SQUADS</h2>
            </div>
            <div className="divide-y divide-[var(--line)]">
              {(data?.squads || []).map((s) => (
                <Link
                  key={s.id}
                  to={`/app/squads/${s.id}`}
                  className={`p-4 flex items-center justify-between gap-3 hover:bg-[var(--raised)]/60 ${
                    s.isMyCollege ? 'bg-[var(--raised)]/40' : ''
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="font-headline text-xl w-7 text-center text-[var(--muted)]">#{s.rank}</span>
                    <SquadCrestSvg crest={s.crest} className="w-9 h-9" />
                    <div>
                      <p className="font-bold text-sm text-[var(--text)]">{s.name}</p>
                      <p className="text-xs text-[var(--muted)]">
                        {s.sport} · {s.college || 'Open'} · {s.memberCount} members
                      </p>
                    </div>
                  </div>
                  <span className="font-headline text-xl text-[var(--lime-text)]">{s.points} pts</span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

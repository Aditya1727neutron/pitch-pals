import React from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  AreaChart,
  Area,
} from 'recharts';
import { apiFetch } from '../lib/api';
import { PublicNavbar, PublicFooter } from '../components/PublicLayout';
import { SkeletonCard } from '../components/UI';

interface MetricsResponse {
  isDemo: boolean;
  kpis: {
    activePlayers: number;
    gamesHosted: number;
    squadFillRate: number;
    repeatPlayRate: number;
    totalBookings: number;
    partnerVenues: number;
    gmv: number;
    commissionEarned: number;
  };
  gamesBySport: Array<{ sport: string; count: number }>;
  weeklyTrend: Array<{ week: string; games: number; fillRate: number; gmv: number }>;
}

export default function MetricsPage() {
  const { data, isLoading } = useQuery({
    queryKey: ['public-metrics'],
    queryFn: () => apiFetch<MetricsResponse>('/api/public/metrics'),
  });

  const k = data?.kpis;

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] pitch-grain">
      <PublicNavbar />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-[var(--lime-text)]">
              LIVE SEEDED TELEMETRY
            </span>
            <h1 className="font-headline text-3xl sm:text-4xl text-[var(--text)] mt-1">
              PITCH PALS PLATFORM METRICS
            </h1>
          </div>
          <span className="px-3 py-1.5 rounded-full text-xs font-bold bg-[var(--surface)] border border-[var(--amber)] text-[var(--amber)]">
            Demo data · computed from local SQLite seed
          </span>
        </div>

        {isLoading || !k ? (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((i) => (
              <SkeletonCard key={i} lines={2} />
            ))}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { label: 'Active Players', value: k.activePlayers, sub: 'Seeded across city' },
                { label: 'Games Hosted', value: k.gamesHosted, sub: 'Across 8 sports' },
                { label: 'Squad Fill Rate', value: `${k.squadFillRate}%`, sub: 'Reached full roster' },
                { label: 'Repeat Play Rate', value: `${k.repeatPlayRate}%`, sub: '2+ games played' },
                { label: 'Confirmed Bookings', value: k.totalBookings, sub: 'Locked venue slots' },
                { label: 'Partner Venues', value: k.partnerVenues, sub: 'Turfs & courts' },
                { label: 'Gross Merchandise Value', value: `₹${k.gmv.toLocaleString('en-IN')}`, sub: 'Demo bookings GMV' },
                { label: 'Commission Earned (12%)', value: `₹${k.commissionEarned.toLocaleString('en-IN')}`, sub: 'Platform take rate' },
              ].map((stat) => (
                <div key={stat.label} className="pp-card p-5 space-y-1">
                  <p className="text-xs font-semibold text-[var(--muted)] uppercase">{stat.label}</p>
                  <p className="font-headline text-3xl text-[var(--lime-text)]">{stat.value}</p>
                  <p className="text-xs text-[var(--muted)]">{stat.sub}</p>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="pp-card p-6 space-y-4">
                <div>
                  <h2 className="font-headline text-xl text-[var(--text)]">WEEKLY GMV GROWTH (₹)</h2>
                  <p className="text-xs text-[var(--muted)]">Demo weekly trajectory</p>
                </div>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={data.weeklyTrend}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" />
                      <XAxis dataKey="week" stroke="var(--muted)" fontSize={12} />
                      <YAxis stroke="var(--muted)" fontSize={12} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: 'var(--surface)',
                          borderColor: 'var(--line)',
                          borderRadius: '10px',
                          color: 'var(--text)',
                        }}
                      />
                      <Area
                        type="monotone"
                        dataKey="gmv"
                        stroke="#B8F34A"
                        fill="#B8F34A"
                        fillOpacity={0.18}
                        strokeWidth={2.5}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="pp-card p-6 space-y-4">
                <div>
                  <h2 className="font-headline text-xl text-[var(--text)]">GAMES BY SPORT</h2>
                  <p className="text-xs text-[var(--muted)]">Live database breakdown</p>
                </div>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.gamesBySport}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" />
                      <XAxis dataKey="sport" stroke="var(--muted)" fontSize={11} />
                      <YAxis stroke="var(--muted)" fontSize={12} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: 'var(--surface)',
                          borderColor: 'var(--line)',
                          borderRadius: '10px',
                          color: 'var(--text)',
                        }}
                      />
                      <Bar dataKey="count" fill="#B8F34A" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          </>
        )}
      </main>

      <PublicFooter />
    </div>
  );
}

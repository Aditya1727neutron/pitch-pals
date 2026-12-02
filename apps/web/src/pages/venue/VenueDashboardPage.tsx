import React from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { Megaphone, Star, Users } from 'lucide-react';
import { apiFetch } from '../../lib/api';
import { useToast } from '../../components/Toast';
import { SkeletonCard, StatusBadge } from '../../components/UI';

export default function VenueDashboardPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['venue-portal-dashboard'],
    queryFn: () => apiFetch<any>('/api/venue-portal/dashboard'),
  });

  const boostMutation = useMutation({
    mutationFn: ({ venueId, featured }: { venueId: string; featured: boolean }) =>
      apiFetch(`/api/venue-portal/venues/${venueId}`, {
        method: 'PATCH',
        body: JSON.stringify({ featured }),
      }),
    onSuccess: (_r, vars) => {
      toast(vars.featured ? 'Featured listing boost activated!' : 'Featured boost paused');
      queryClient.invalidateQueries({ queryKey: ['venue-portal-dashboard'] });
    },
    onError: (err: any) => toast(err.message, 'error'),
  });

  const discountSlotMutation = useMutation({
    mutationFn: (slotId: string) =>
      apiFetch(`/api/venue-portal/slots/${slotId}`, {
        method: 'PATCH',
        body: JSON.stringify({ discountPct: 20 }),
      }),
    onSuccess: () => {
      toast('Applied 20% off-peak boost to empty slot!');
      queryClient.invalidateQueries({ queryKey: ['venue-portal-dashboard'] });
    },
  });

  if (isLoading || !data) {
    return (
      <div className="space-y-4">
        <SkeletonCard lines={4} />
        <SkeletonCard lines={6} />
      </div>
    );
  }

  const k = data.kpis;
  const primaryVenue = data.venues?.[0];

  return (
    <div className="space-y-6 animate-page-enter">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-[var(--lime-text)]">
            VENUE PARTNER DASHBOARD · DEMO DATA
          </span>
          <h1 className="font-headline text-3xl sm:text-4xl text-[var(--text)] mt-1">
            REVENUE, OCCUPANCY &amp; SQUAD SLOTS
          </h1>
        </div>
        {primaryVenue && (
          <button
            type="button"
            onClick={() =>
              boostMutation.mutate({ venueId: primaryVenue.id, featured: !primaryVenue.featured })
            }
            className={primaryVenue.featured ? 'pp-btn-primary text-xs' : 'pp-btn-secondary text-xs'}
          >
            <Megaphone className="w-4 h-4" />
            {primaryVenue.featured ? `Featured Boost ON (${primaryVenue.name})` : `Boost ${primaryVenue.name}`}
          </button>
        )}
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {[
          { label: "Today's Bookings", value: k.todayBookingsCount, accent: true },
          { label: '7-Day Occupancy', value: `${k.occupancyPct}%` },
          { label: 'Gross Revenue', value: `₹${k.monthRevenue.toLocaleString('en-IN')}` },
          { label: 'Commission (12%)', value: `₹${k.commissionPayable.toLocaleString('en-IN')}` },
          { label: 'Net Partner Payout', value: `₹${k.netPayout.toLocaleString('en-IN')}`, accent: true },
        ].map((stat) => (
          <div key={stat.label} className="pp-card p-5 space-y-1">
            <p className="text-xs font-semibold uppercase text-[var(--muted)]">{stat.label}</p>
            <p className={`font-headline text-3xl ${stat.accent ? 'text-[var(--lime-text)]' : 'text-[var(--text)]'}`}>
              {stat.value}
            </p>
          </div>
        ))}
      </div>

      {/* Empty Slot Alerts */}
      <div className="pp-card p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-headline text-xl text-[var(--text)]">EMPTY-SLOT ALERTS (TODAY &amp; TOMORROW)</h2>
            <p className="text-xs text-[var(--muted)]">
              Boost unbooked slots with a 20% discount or Featured Listing to attract nearby squads.
            </p>
          </div>
          <Link to="/venue/slots" className="text-xs font-bold text-[var(--lime-text)] hover:underline">
            Open Full Slot Calendar →
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {(data.emptySlotAlerts || []).map((sl: any) => (
            <div key={sl.id} className="p-3.5 rounded-xl bg-[var(--raised)] border border-[var(--line)] space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-[var(--text)]">{sl.venueName}</span>
                {sl.discountPct > 0 && (
                  <span className="px-2 py-0.5 rounded bg-[var(--lime)] text-[var(--lime-ink)] font-bold text-[10px]">
                    {sl.discountPct}% OFF
                  </span>
                )}
              </div>
              <p className="text-xs text-[var(--muted)]">
                {sl.date} · {sl.startTime}–{sl.endTime}
              </p>
              <button
                type="button"
                onClick={() => discountSlotMutation.mutate(sl.id)}
                disabled={sl.discountPct >= 20}
                className="pp-btn-secondary w-full text-xs py-1.5"
              >
                {sl.discountPct >= 20 ? 'Boosted (20% Off)' : 'Boost This Slot (20% Off)'}
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Analytics Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 pp-card p-6 space-y-4">
          <h2 className="font-headline text-xl text-[var(--text)]">BOOKINGS &amp; REVENUE BY DAY</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.dailyTrend || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" />
                <XAxis dataKey="date" stroke="var(--muted)" fontSize={12} />
                <YAxis stroke="var(--muted)" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--surface)',
                    borderColor: 'var(--line)',
                    borderRadius: '10px',
                    color: 'var(--text)',
                  }}
                />
                <Bar dataKey="revenue" fill="#B8F34A" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 pp-card p-6 space-y-4">
          <h2 className="font-headline text-xl text-[var(--text)]">PEAK HOURS HEATMAP</h2>
          <div className="space-y-2.5">
            {(data.peakHours || []).map((ph: any) => (
              <div key={ph.hour} className="space-y-1 text-xs">
                <div className="flex justify-between">
                  <span className="font-bold text-[var(--text)]">{ph.hour}</span>
                  <span className="text-[var(--muted)]">
                    {ph.booked}/{ph.total} booked ({ph.pct}%)
                  </span>
                </div>
                <div className="h-2.5 rounded-full bg-[var(--raised)] overflow-hidden">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${Math.max(4, ph.pct)}%`,
                      backgroundColor: ph.pct >= 50 ? 'var(--lime)' : 'var(--amber)',
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Repeat Squads & Reviews Inbox */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 pp-card p-6 space-y-3">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-[var(--lime-text)]" />
            <h2 className="font-headline text-xl text-[var(--text)]">REPEAT SQUADS</h2>
          </div>
          <div className="divide-y divide-[var(--line)]">
            {(data.repeatSquads || []).map((sq: any) => (
              <div key={sq.name} className="py-2.5 flex items-center justify-between text-xs">
                <div>
                  <p className="font-bold text-[var(--text)]">{sq.name}</p>
                  <p className="text-[var(--muted)]">{sq.bookings} booking(s)</p>
                </div>
                <span className="font-extrabold text-[var(--lime-text)]">₹{sq.spend}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-7 pp-card p-6 space-y-3">
          <h2 className="font-headline text-xl text-[var(--text)]">REVIEWS INBOX</h2>
          <div className="space-y-2.5">
            {(data.reviewsInbox || []).slice(0, 5).map((r: any) => (
              <div key={r.id} className="p-3 rounded-xl bg-[var(--raised)] border border-[var(--line)] text-xs space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[var(--text)]">
                    {r.user.name} · <span className="text-[var(--muted)]">{r.venueName}</span>
                  </span>
                  <span className="inline-flex items-center gap-1 font-bold text-[var(--amber)]">
                    <Star className="w-3.5 h-3.5 fill-[var(--amber)]" /> {r.rating}
                  </span>
                </div>
                <p className="text-[var(--muted)]">{r.comment}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Bookings Quick Table */}
      <div className="pp-card p-6 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-headline text-xl text-[var(--text)]">RECENT SQUAD BOOKINGS</h2>
          <Link to="/venue/bookings" className="text-xs font-bold text-[var(--lime-text)] hover:underline">
            All Bookings →
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--line)] text-[var(--muted)] uppercase">
                <th className="py-2 pr-4">Code</th>
                <th className="py-2 pr-4">Venue</th>
                <th className="py-2 pr-4">Squad / Captain</th>
                <th className="py-2 pr-4">Slot</th>
                <th className="py-2 pr-4">Total</th>
                <th className="py-2 pr-4">12% Comm.</th>
                <th className="py-2">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--line)]">
              {(data.recentBookings || []).slice(0, 6).map((b: any) => (
                <tr key={b.id}>
                  <td className="py-2.5 pr-4 font-bold">{b.bookingCode}</td>
                  <td className="py-2.5 pr-4">{b.venueName}</td>
                  <td className="py-2.5 pr-4">{b.squad?.name || b.user?.name} ({b.headcount})</td>
                  <td className="py-2.5 pr-4">{b.date} · {b.startTime}</td>
                  <td className="py-2.5 pr-4 font-bold">₹{b.totalAmount}</td>
                  <td className="py-2.5 pr-4 text-[var(--muted)]">₹{b.commissionAmount}</td>
                  <td className="py-2.5"><StatusBadge status={b.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

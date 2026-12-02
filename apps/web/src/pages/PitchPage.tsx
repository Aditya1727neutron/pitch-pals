import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Play, ArrowRight, CheckCircle2, X, Users, Target, TrendingUp } from 'lucide-react';
import { PublicNavbar, PublicFooter } from '../components/PublicLayout';
import { apiFetch } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';

const TOUR_STEPS = [
  {
    title: '1. Sign in as Demo Player (Aarav Mehta)',
    detail: 'Explore Aarav’s dashboard: his confirmed Turf Arena 5v5 game, matched games nearby, reliability ring (95%), and pending squad invite.',
  },
  {
    title: '2. Discover Games & Create a Squad Game',
    detail: 'Visit /app/games/new to post a game at Green Field Turf. Watch auto-fill player suggestions appear with match % and invite them.',
  },
  {
    title: '3. Test Squad Fill & Auto-Refund Flows',
    detail: 'Open any game detail page to test joining, filling the squad -> Venue Confirmed, simulating a missed deadline -> Auto-Refund, and rating teammates.',
  },
  {
    title: '4. Real-Time Chat & Venue Partner Portal',
    detail: 'Open /app/chat for live Socket.IO messages + demo teammate auto-replies, then log in as Demo Venue Owner to see 12% commission & occupancy analytics.',
  },
];

export default function PitchPage() {
  const [tourOpen, setTourOpen] = useState(false);
  const { setUser } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();

  const launchDemo = async (role: 'PLAYER' | 'VENUE_OWNER') => {
    try {
      const data = await apiFetch<{ user: any }>('/api/auth/demo', {
        method: 'POST',
        body: JSON.stringify({ role }),
      });
      setUser(data.user);
      toast(`Signed in as demo ${role === 'VENUE_OWNER' ? 'venue owner' : 'player'}`);
      navigate(role === 'VENUE_OWNER' ? '/venue' : '/app');
    } catch (err: any) {
      toast(err.message || 'Demo login failed', 'error');
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] pitch-grain">
      <PublicNavbar />

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-12 space-y-12">
        {/* Header */}
        <section className="pp-card p-8 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <span className="text-xs font-bold uppercase tracking-widest text-[var(--lime-text)]">
              ENTREPRENEURSHIP PITCH SUMMARY · TEAM DEXSLAYERS
            </span>
            <span className="text-xs font-semibold px-3 py-1 rounded-full bg-[var(--raised)] border border-[var(--line)] text-[var(--muted)]">
              Market figures marked as estimates · Prototype demo
            </span>
          </div>

          <h1 className="font-headline text-4xl sm:text-5xl text-[var(--text)]">
            WHY PITCH PALS WINS INDIA&apos;S PICKUP SPORTS MARKET
          </h1>
          <p className="text-base text-[var(--muted)] max-w-3xl">
            Existing platforms sell empty turf inventory to already-formed groups. Pitch Pals solves
            the upstream bottleneck: assembling verified, reliable, skill-matched squads first, then
            locking venues automatically.
          </p>

          <div className="flex flex-wrap gap-3 pt-2">
            <button type="button" onClick={() => setTourOpen(true)} className="pp-btn-primary text-sm">
              <Play className="w-4 h-4" /> Start Demo Tour
            </button>
            <button type="button" onClick={() => launchDemo('PLAYER')} className="pp-btn-secondary text-sm">
              Launch Player Demo <ArrowRight className="w-4 h-4" />
            </button>
            <button type="button" onClick={() => launchDemo('VENUE_OWNER')} className="pp-btn-secondary text-sm">
              Launch Venue Partner Demo
            </button>
            <Link to="/metrics" className="text-sm font-bold text-[var(--lime-text)] self-center px-2 hover:underline">
              Open Live KPI Dashboard →
            </Link>
          </div>
        </section>

        {/* Problem Stats */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            { stat: '72%', label: 'Amateur players struggle to assemble full teams on short notice (survey est.)' },
            { stat: '3+ APPS', label: 'Fragmented coordination across WhatsApp groups, Instagram DMs & UPI splits' },
            { stat: '35-45%', label: 'Off-peak weekday turf slots go unbooked across urban Indian cities (est.)' },
          ].map((item) => (
            <div key={item.stat} className="pp-card p-6 space-y-2">
              <p className="font-headline text-4xl text-[var(--lime-text)]">{item.stat}</p>
              <p className="text-sm text-[var(--muted)]">{item.label}</p>
            </div>
          ))}
        </section>

        {/* Market Sizing */}
        <section className="space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <h2 className="font-headline text-2xl sm:text-3xl text-[var(--text)]">
              MARKET SIZING (ESTIMATES)
            </h2>
            <span className="text-xs text-[var(--muted)]">India urban turf &amp; court economy</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="pp-card p-6 space-y-2 border-t-4" style={{ borderTopColor: 'var(--lime)' }}>
              <div className="flex items-center gap-2 text-xs font-bold uppercase text-[var(--lime-text)]">
                <Target className="w-4 h-4" /> TAM (ESTIMATE)
              </div>
              <p className="font-headline text-3xl text-[var(--text)]">~US$400M → $1.1B</p>
              <p className="text-xs text-[var(--muted)]">
                India turf &amp; amateur court slot market in 2026, projected to reach US$1.1B by 2035.
              </p>
            </div>
            <div className="pp-card p-6 space-y-2 border-t-4" style={{ borderTopColor: 'var(--amber)' }}>
              <div className="flex items-center gap-2 text-xs font-bold uppercase text-[var(--amber)]">
                <Users className="w-4 h-4" /> SAM (ESTIMATE)
              </div>
              <p className="font-headline text-3xl text-[var(--text)]">~US$120–160M</p>
              <p className="text-xs text-[var(--muted)]">
                Tier-1 &amp; Tier-2 college campuses and young urban professionals playing weekly pickup games.
              </p>
            </div>
            <div className="pp-card p-6 space-y-2 border-t-4" style={{ borderTopColor: 'var(--text)' }}>
              <div className="flex items-center gap-2 text-xs font-bold uppercase text-[var(--text)]">
                <TrendingUp className="w-4 h-4" /> SOM (3-YR TARGET EST.)
              </div>
              <p className="font-headline text-3xl text-[var(--text)]">~₹7 Cr GMV / YR</p>
              <p className="text-xs text-[var(--muted)]">
                Capture across 6 cities, 50,000 players, and 150 partner turf/court facilities.
              </p>
            </div>
          </div>
        </section>

        {/* Business Model + 5 Differentiators */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="pp-card p-6 space-y-4">
            <h2 className="font-headline text-2xl text-[var(--text)]">REVENUE STREAMS</h2>
            <ul className="space-y-3 text-sm">
              {[
                ['12% Booking Commission', 'Earned on every confirmed full-squad venue booking.'],
                ['Pitch Pals Pro (₹49/month)', 'Priority matching, advanced filters & recurring weekly runs.'],
                ['Featured Venue Listings', 'Turfs pay to boost empty off-peak slots in local feeds.'],
                ['Sponsored Campus Events', 'Inter-college ladders & weekend knockout tournaments.'],
              ].map(([title, desc]) => (
                <li key={title} className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[var(--lime-text)] mt-0.5 shrink-0" />
                  <div>
                    <p className="font-bold text-[var(--text)]">{title}</p>
                    <p className="text-xs text-[var(--muted)]">{desc}</p>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <div className="pp-card p-6 space-y-4">
            <h2 className="font-headline text-2xl text-[var(--text)]">5 CORE DIFFERENTIATORS</h2>
            <ul className="space-y-2.5 text-sm text-[var(--muted)]">
              <li><strong className="text-[var(--text)]">1. Squad-first booking:</strong> venue confirms only when team hits 100%.</li>
              <li><strong className="text-[var(--text)]">2. Skill-verified matching:</strong> level &amp; position balance per game.</li>
              <li><strong className="text-[var(--text)]">3. Reliability score:</strong> show-up accountability penalises ghosting.</li>
              <li><strong className="text-[var(--text)]">4. Split-and-hold payments:</strong> automatic refund if deadline misses.</li>
              <li><strong className="text-[var(--text)]">5. Campus communities:</strong> verified college networks &amp; ladders.</li>
            </ul>
          </div>
        </section>

        {/* Roadmap */}
        <section className="space-y-4">
          <h2 className="font-headline text-2xl sm:text-3xl text-[var(--text)]">3-YEAR ROLLOUT ROADMAP</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {[
              { yr: 'YEAR 1', stats: '1 City · 2,000 Players · 15 Venues', detail: 'Beachhead launch across Delhi NCR campuses (IITD, DU, DTU, NSUT).' },
              { yr: 'YEAR 2', stats: '3 Cities · 15,000 Players · 60 Venues', detail: 'Expand to Bengaluru & Mumbai; roll out Pro tier & featured venue boosts.' },
              { yr: 'YEAR 3', stats: '6 Cities · 50,000 Players · 150 Venues', detail: 'Inter-city college leagues, corporate squads, ~₹7 Cr annualised GMV.' },
            ].map((r) => (
              <div key={r.yr} className="pp-card p-6 space-y-2">
                <span className="text-xs font-bold uppercase text-[var(--lime-text)]">{r.yr}</span>
                <p className="font-headline text-xl text-[var(--text)]">{r.stats}</p>
                <p className="text-xs text-[var(--muted)]">{r.detail}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Team DEXSLAYERS */}
        <section className="pp-card p-6 space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <h2 className="font-headline text-2xl text-[var(--text)]">TEAM DEXSLAYERS (5 MEMBERS)</h2>
            <span className="text-xs font-bold text-[var(--lime-text)]">@pitch_palss</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            {[
              ['Product & Growth', 'Squad UX & Campus GTM'],
              ['Full-Stack Engineering', 'Realtime Matching & API'],
              ['Design & Brand', 'Sports Identity & Maps'],
              ['Venue Partnerships', 'Turf Onboarding & Ops'],
              ['Finance & Strategy', 'Unit Economics & Pilots'],
            ].map(([role, sub], idx) => (
              <div key={role} className="p-3.5 rounded-xl bg-[var(--raised)] border border-[var(--line)]">
                <p className="font-headline text-sm text-[var(--text)]">DEX {idx + 1}</p>
                <p className="text-xs font-semibold text-[var(--lime-text)] mt-0.5">{role}</p>
                <p className="text-[11px] text-[var(--muted)] mt-1">{sub}</p>
              </div>
            ))}
          </div>
        </section>
      </main>

      {tourOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="pp-card max-w-lg w-full p-6 space-y-4 animate-slot-pop">
            <div className="flex items-center justify-between">
              <h3 className="font-headline text-2xl text-[var(--text)]">2-MINUTE DEMO TOUR</h3>
              <button type="button" onClick={() => setTourOpen(false)} aria-label="Close tour">
                <X className="w-5 h-5 text-[var(--muted)]" />
              </button>
            </div>
            <div className="space-y-3">
              {TOUR_STEPS.map((s) => (
                <div key={s.title} className="p-3 rounded-xl bg-[var(--raised)] border border-[var(--line)]">
                  <p className="text-sm font-bold text-[var(--text)]">{s.title}</p>
                  <p className="text-xs text-[var(--muted)] mt-1">{s.detail}</p>
                </div>
              ))}
            </div>
            <div className="flex gap-2.5 pt-2">
              <button type="button" onClick={() => launchDemo('PLAYER')} className="pp-btn-primary flex-1 text-sm">
                Start as Demo Player
              </button>
              <button type="button" onClick={() => launchDemo('VENUE_OWNER')} className="pp-btn-secondary flex-1 text-sm">
                Start as Venue Partner
              </button>
            </div>
          </div>
        </div>
      )}

      <PublicFooter />
    </div>
  );
}

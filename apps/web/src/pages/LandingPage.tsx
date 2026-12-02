import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  Check,
  ChevronDown,
  MapPin,
  ShieldCheck,
  Users,
  Wallet,
  GraduationCap,
  Clock,
  CheckCircle2,
  XCircle,
  Building2,
} from 'lucide-react';
import { apiFetch, SPORTS } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { PublicNavbar, PublicFooter } from '../components/PublicLayout';
import { HeroPitchLines, PitchLineDivider, VenueCourtIllustration } from '../components/SportArt';
import { StatusBadge } from '../components/UI';

interface TickerGame {
  id: string;
  title: string;
  sport: string;
  date: string;
  startTime: string;
  venueName: string;
  area: string;
  joinedCount: number;
  playersNeeded: number;
  costPerHead: number;
  skillMin: string;
  skillMax: string;
  status: string;
}

const FAQS = [
  {
    q: 'What happens if our squad does not fill before the deadline?',
    a: 'Your payment is only held until the squad fills. If the minimum roster is not reached by the squad deadline, the game auto-cancels and 100% of your held share returns to your wallet instantly.',
  },
  {
    q: 'How is the Reliability Score calculated?',
    a: 'It combines verified match attendance (45%), on-time check-ins (30%), and post-game peer ratings (25%), with a −6 point penalty for unexcused no-shows.',
  },
  {
    q: 'How does Campus Verification work?',
    a: 'Students verify once with their .ac.in or .edu college email to unlock campus-only games, college ladders, and verified squad badges.',
  },
  {
    q: 'What does Pitch Pals charge venue partners?',
    a: 'Listing a turf or court is free during our pilot. Pitch Pals charges a 12% commission only on confirmed, full-squad bookings — plus optional featured slot boosts for off-peak hours.',
  },
  {
    q: 'Can I configure Pitch Pals for cities outside Delhi NCR?',
    a: 'Yes! The demo city is configurable in one config file (Delhi NCR, Bengaluru, or Mumbai) with centre coordinates and 10 local neighbourhoods.',
  },
];

export default function LandingPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const { data: tickerData } = useQuery({
    queryKey: ['public-ticker'],
    queryFn: () => apiFetch<{ games: TickerGame[] }>('/api/public/ticker'),
  });

  const tickerGames = tickerData?.games || [];

  const handleJoinClick = (gameId: string) => {
    if (user) {
      navigate(`/app/games/${gameId}`);
    } else {
      navigate(`/register?join=${gameId}`);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] pitch-grain">
      <PublicNavbar />

      {/* Live Game Ticker */}
      <div className="border-b border-[var(--line)] bg-[var(--surface)] overflow-hidden py-2.5">
        {tickerGames.length > 0 ? (
          <div className="flex w-max animate-ticker gap-4 px-4">
            {[...tickerGames, ...tickerGames].map((g, i) => (
              <div
                key={`${g.id}-${i}`}
                className="flex items-center gap-3 px-3.5 py-1.5 rounded-full bg-[var(--raised)] border border-[var(--line)] text-xs shrink-0"
              >
                <span className="font-bold text-[var(--lime-text)] uppercase">{g.sport}</span>
                <span className="font-semibold text-[var(--text)]">{g.venueName}</span>
                <span className="text-[var(--muted)]">
                  {g.startTime} · {g.joinedCount}/{g.playersNeeded} joined · ₹{g.costPerHead}
                </span>
                <button
                  type="button"
                  onClick={() => handleJoinClick(g.id)}
                  className="px-2.5 py-0.5 rounded-full bg-[var(--lime)] text-[var(--lime-ink)] font-extrabold text-[11px] hover:brightness-95"
                >
                  JOIN
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div className="max-w-7xl mx-auto px-6 text-xs text-[var(--muted)]">
            Loading live games across Delhi NCR turfs...
          </div>
        )}
      </div>

      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-[var(--line)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14 md:py-22 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-6 relative z-10">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[var(--surface)] border border-[var(--line)] text-xs font-semibold text-[var(--muted)]">
              <span className="w-2 h-2 rounded-full bg-[var(--lime)]" />
              SQUAD-FIRST SPORTS PLATFORM · INDIA
            </div>

            <h1 className="font-headline text-4xl sm:text-6xl lg:text-[64px] text-[var(--text)]">
              FIND YOUR GAME.
              <br />
              <span className="text-[var(--lime-text)]">FIND YOUR PEOPLE.</span>
            </h1>

            <p className="text-base sm:text-lg text-[var(--muted)] max-w-2xl leading-relaxed">
              The game is better together. Instead of booking a turf and chasing flaky WhatsApp
              groups, post a game on Pitch Pals — we match nearby players by skill and reliability,
              split the cost per head, and lock the venue only when your squad is full.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                to={user ? '/app' : '/register'}
                className="pp-btn-primary text-sm sm:text-base px-6 py-3"
              >
                {user ? 'Go to Dashboard' : 'Build Your Squad'}
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link to="/login" className="pp-btn-secondary text-sm sm:text-base px-5 py-3">
                1-Click Demo Login
              </Link>
              <Link
                to="/pitch"
                className="text-sm font-bold text-[var(--lime-text)] hover:underline px-3 py-2"
              >
                Judges Pitch Deck →
              </Link>
            </div>

            <div className="grid grid-cols-3 gap-4 pt-4 max-w-lg border-t border-[var(--line)]">
              <div>
                <p className="font-headline text-2xl text-[var(--text)]">0₹ RISK</p>
                <p className="text-xs text-[var(--muted)]">Held until squad fills</p>
              </div>
              <div>
                <p className="font-headline text-2xl text-[var(--text)]">8 SPORTS</p>
                <p className="text-xs text-[var(--muted)]">Turf, court & box formats</p>
              </div>
              <div>
                <p className="font-headline text-2xl text-[var(--text)]">SHOW-UP %</p>
                <p className="text-xs text-[var(--muted)]">Verified reliability score</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 relative">
            <div className="absolute -inset-6 opacity-55">
              <HeroPitchLines />
            </div>
            <div className="pp-card p-6 relative z-10 space-y-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-[var(--lime-text)]">
                  LIVE SQUAD EXAMPLE
                </span>
                <StatusBadge status="FILLING" />
              </div>
              <div>
                <h2 className="font-headline text-2xl text-[var(--text)]">
                  FOOTBALL 5V5 · TURF ARENA
                </h2>
                <p className="text-sm text-[var(--muted)] mt-1">
                  Tonight · 19:00 – 20:00 · Saket · Intermediate–Advanced
                </p>
              </div>
              <div className="grid grid-cols-5 gap-2">
                {['Rohan S.', 'Aarav M.', 'Ananya K.', 'Imran A.', 'Kabir K.', 'Siddharth', 'Arjun', 'Open', 'Open', 'Open'].map(
                  (slot, idx) => {
                    const filled = slot !== 'Open';
                    return (
                      <div
                        key={idx}
                        className={`rounded-lg px-2 py-2 text-center border text-[11px] font-semibold ${
                          filled
                            ? 'bg-[var(--raised)] border-[var(--lime)] text-[var(--text)]'
                            : 'border-dashed border-[var(--line)] text-[var(--muted)]'
                        }`}
                      >
                        {slot}
                      </div>
                    );
                  }
                )}
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-[var(--line)] text-sm">
                <div>
                  <span className="text-[var(--muted)]">Split hold: </span>
                  <span className="font-extrabold text-[var(--text)]">₹120 / player</span>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    tickerGames[0] ? handleJoinClick(tickerGames[0].id) : navigate('/register')
                  }
                  className="pp-btn-primary text-xs py-2 px-4"
                >
                  Claim Spot (3 left)
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Problem Story */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5 space-y-3">
            <p className="text-xs font-bold uppercase tracking-widest text-[var(--lime-text)]">
              THE REAL PROBLEM
            </p>
            <h2 className="font-headline text-3xl sm:text-4xl text-[var(--text)]">
              TONIGHT: YOU WANT BADMINTON AT 8 PM.
            </h2>
            <p className="text-sm text-[var(--muted)] leading-relaxed">
              Booking a court is the easy part. Finding 3 equally matched players who won&apos;t ghost
              30 minutes before tip-off is why half of campus games never happen.
            </p>
          </div>
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="pp-card p-5 space-y-2 border-l-4" style={{ borderLeftColor: 'var(--red)' }}>
              <p className="text-xs font-bold uppercase text-[var(--red)]">WITHOUT PITCH PALS</p>
              <ul className="space-y-2 text-sm text-[var(--muted)]">
                <li>1. Pay ₹1,000 upfront to book a turf slot alone</li>
                <li>2. Spam 4 dead WhatsApp &amp; Instagram groups</li>
                <li>3. Two friends bail last minute; skill mismatch ruins it</li>
                <li>4. Eat the loss or cancel with zero refund</li>
              </ul>
            </div>
            <div className="pp-card p-5 space-y-2 border-l-4" style={{ borderLeftColor: 'var(--lime)' }}>
              <p className="text-xs font-bold uppercase text-[var(--lime-text)]">WITH PITCH PALS</p>
              <ul className="space-y-2 text-sm text-[var(--text)]">
                <li>1. Post sport, time, and skill band in 30 seconds</li>
                <li>2. Nearby reliable players fill the open roster slots</li>
                <li>3. Everyone&apos;s split share stays on hold until full</li>
                <li>4. Squad hits 100% → venue locks automatically</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      <PitchLineDivider />

      {/* 5-Step How It Works */}
      <section id="how-it-works" className="max-w-7xl mx-auto px-4 sm:px-6 py-16 space-y-8">
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-bold uppercase tracking-widest text-[var(--lime-text)]">
            NO MORE EMPTY TEAMS
          </p>
          <h2 className="font-headline text-3xl sm:text-4xl text-[var(--text)]">
            HOW PITCH PALS WORKS IN 5 STEPS
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {[
            { step: '01', title: 'DISCOVER', desc: 'Browse open games & players within your radius on the live map.' },
            { step: '02', title: 'CONNECT', desc: 'Chat in real time with matched teammates before kickoff.' },
            { step: '03', title: 'BUILD YOUR TEAM', desc: 'Fill missing positions (GK, Striker, Doubles partner) fast.' },
            { step: '04', title: 'FIND YOUR VENUE', desc: 'Turf locks only once the squad fills; split pay holds safely.' },
            { step: '05', title: 'PLAY & RATE', desc: 'Check in on time, rate teammates, and climb campus ladders.' },
          ].map((item) => (
            <div key={item.step} className="pp-card p-5 flex flex-col justify-between gap-4">
              <span className="font-headline text-3xl text-[var(--lime-text)]">{item.step}</span>
              <div>
                <h3 className="font-headline text-lg text-[var(--text)]">{item.title}</h3>
                <p className="text-xs text-[var(--muted)] mt-1.5 leading-relaxed">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 5 Differentiators - Asymmetric editorial layout */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-8">
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-bold uppercase tracking-widest text-[var(--lime-text)]">
            BUILT FOR INDIAN PICKUP SPORTS
          </p>
          <h2 className="font-headline text-3xl sm:text-4xl text-[var(--text)]">
            FIVE MOATS THAT KEEP GAMES HAPPENING
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
          <div className="md:col-span-7 pp-card p-6 flex flex-col justify-between gap-4">
            <div className="w-10 h-10 rounded-xl bg-[var(--raised)] border border-[var(--line)] flex items-center justify-center text-[var(--lime-text)]">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-headline text-xl text-[var(--text)]">
                1. SQUAD-FIRST BOOKING (ZERO EMPTY TURFS)
              </h3>
              <p className="text-sm text-[var(--muted)] mt-2">
                Games progress transparently from Open → Filling → Squad Full → Venue Confirmed. The
                turf booking only triggers when every slot is accounted for.
              </p>
            </div>
          </div>

          <div className="md:col-span-5 pp-card p-6 flex flex-col justify-between gap-4">
            <div className="w-10 h-10 rounded-xl bg-[var(--raised)] border border-[var(--line)] flex items-center justify-center text-[var(--lime-text)]">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-headline text-xl text-[var(--text)]">2. SKILL-VERIFIED MATCHING</h3>
              <p className="text-sm text-[var(--muted)] mt-2">
                Every player carries sport-specific levels (Beginner to Competitive) and preferred
                positions so 5v5 matches stay balanced.
              </p>
            </div>
          </div>

          <div className="md:col-span-4 pp-card p-6 space-y-3">
            <Clock className="w-6 h-6 text-[var(--lime-text)]" />
            <h3 className="font-headline text-lg text-[var(--text)]">3. RELIABILITY SCORE</h3>
            <p className="text-sm text-[var(--muted)]">
              Track attendance and on-time arrival. High-reliability players get priority invites;
              no-shows lose score.
            </p>
          </div>

          <div className="md:col-span-4 pp-card p-6 space-y-3">
            <Wallet className="w-6 h-6 text-[var(--lime-text)]" />
            <h3 className="font-headline text-lg text-[var(--text)]">4. SPLIT-AND-HOLD PAY</h3>
            <p className="text-sm text-[var(--muted)]">
              Split per head upfront. Held money auto-refunds if the squad misses its fill deadline.
            </p>
          </div>

          <div className="md:col-span-4 pp-card p-6 space-y-3">
            <GraduationCap className="w-6 h-6 text-[var(--lime-text)]" />
            <h3 className="font-headline text-lg text-[var(--text)]">5. CAMPUS COMMUNITIES</h3>
            <p className="text-sm text-[var(--muted)]">
              Verified IIT/DU/DTU/NSUT campus squads and live inter-college ladders drive organic
              weekly retention.
            </p>
          </div>
        </div>
      </section>

      {/* Comparison Table */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-14">
        <div className="pp-card overflow-hidden">
          <div className="p-6 border-b border-[var(--line)]">
            <h2 className="font-headline text-2xl sm:text-3xl text-[var(--text)]">
              TYPICAL VENUE-FIRST APPS VS PITCH PALS
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-[var(--line)] bg-[var(--raised)]">
                  <th className="py-3.5 px-6 font-bold text-[var(--muted)]">Capability</th>
                  <th className="py-3.5 px-6 font-bold text-[var(--muted)]">Typical Booking App</th>
                  <th className="py-3.5 px-6 font-bold text-[var(--lime-text)]">Pitch Pals</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--line)]">
                {[
                  ['Squad fill before booking', 'Book whole turf first, scramble later', 'Venue locks only when roster is full'],
                  ['Skill matching', 'Random walk-ins or group links', 'Beginner–Competitive bands + match %'],
                  ['Reliability / no-show score', 'None', 'Show-up & on-time reliability score'],
                  ['Split-and-hold payments', 'One organiser pays entire bill', 'Per-head hold, auto-refund on unfilled deadline'],
                  ['Campus communities', 'Generic directory', 'Verified campus badges & college ladders'],
                ].map(([cap, typ, pp]) => (
                  <tr key={cap}>
                    <td className="py-3.5 px-6 font-semibold text-[var(--text)]">{cap}</td>
                    <td className="py-3.5 px-6 text-[var(--muted)]">
                      <span className="inline-flex items-center gap-1.5">
                        <XCircle className="w-4 h-4 text-[var(--red)] shrink-0" />
                        {typ}
                      </span>
                    </td>
                    <td className="py-3.5 px-6 text-[var(--text)] font-medium">
                      <span className="inline-flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4 text-[var(--lime-text)] shrink-0" />
                        {pp}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Sports Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-6">
        <h2 className="font-headline text-3xl text-[var(--text)]">8 SPORTS. ONE SQUAD GRAPH.</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {SPORTS.map((sport) => (
            <div key={sport} className="pp-card overflow-hidden group">
              <VenueCourtIllustration sport={sport} className="w-full h-24" />
              <div className="p-3.5 flex items-center justify-between">
                <span className="font-headline text-base text-[var(--text)]">{sport}</span>
                <MapPin className="w-4 h-4 text-[var(--lime-text)]" />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* For Venue Partners */}
      <section id="for-venues" className="max-w-7xl mx-auto px-4 sm:px-6 py-14">
        <div className="pp-card p-8 md:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-4">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase text-[var(--lime-text)]">
              <Building2 className="w-4 h-4" /> FOR TURF, COURT &amp; ACADEMY PARTNERS
            </div>
            <h2 className="font-headline text-3xl sm:text-4xl text-[var(--text)]">
              FILL EMPTY OFF-PEAK SLOTS WITH VERIFIED SQUADS
            </h2>
            <p className="text-sm text-[var(--muted)] leading-relaxed">
              Stop leaving 4 PM and 9 PM slots idle. Pitch Pals delivers full, pre-paid squads directly
              to your slot calendar. Free listing during pilot — pay a flat 12% commission only on
              completed squad bookings.
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Link to="/register?role=VENUE_OWNER" className="pp-btn-primary text-sm">
                Onboard Your Venue <ArrowRight className="w-4 h-4" />
              </Link>
              <Link to="/login" className="pp-btn-secondary text-sm">
                Preview Venue Portal
              </Link>
            </div>
          </div>
          <div className="lg:col-span-5 grid grid-cols-2 gap-3">
            {[
              { val: '12%', label: 'Booking commission only on filled slots' },
              { val: '₹0', label: 'Free venue listing during pilot' },
              { val: 'BOOST', label: 'Featured slot promos for empty hours' },
              { val: 'AUTO', label: 'Off-peak discounts & squad analytics' },
            ].map((b) => (
              <div key={b.label} className="p-4 rounded-xl bg-[var(--raised)] border border-[var(--line)]">
                <p className="font-headline text-2xl text-[var(--lime-text)]">{b.val}</p>
                <p className="text-xs text-[var(--muted)] mt-1">{b.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-6">
        <h2 className="font-headline text-3xl text-[var(--text)]">SIMPLE PLAYER PRICING</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl">
          <div className="pp-card p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-headline text-2xl text-[var(--text)]">FREE PLAYER</h3>
              <span className="font-headline text-2xl text-[var(--text)]">₹0</span>
            </div>
            <ul className="space-y-2.5 text-sm text-[var(--muted)]">
              <li className="flex items-center gap-2"><Check className="w-4 h-4 text-[var(--lime-text)]" /> Join &amp; host unlimited public games</li>
              <li className="flex items-center gap-2"><Check className="w-4 h-4 text-[var(--lime-text)]" /> Split-and-hold wallet protection</li>
              <li className="flex items-center gap-2"><Check className="w-4 h-4 text-[var(--lime-text)]" /> Real-time game, squad &amp; DM chat</li>
              <li className="flex items-center gap-2"><Check className="w-4 h-4 text-[var(--lime-text)]" /> Campus verification &amp; reliability score</li>
            </ul>
            <Link to="/register" className="pp-btn-secondary w-full text-sm">
              Start Free
            </Link>
          </div>

          <div className="pp-card p-6 space-y-4 border-2 border-[var(--lime)]">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[11px] font-bold uppercase text-[var(--lime-text)]">PRO MEMBERSHIP</span>
                <h3 className="font-headline text-2xl text-[var(--text)]">PITCH PALS PRO</h3>
              </div>
              <span className="font-headline text-2xl text-[var(--lime-text)]">₹49/MO</span>
            </div>
            <ul className="space-y-2.5 text-sm text-[var(--text)]">
              <li className="flex items-center gap-2"><Check className="w-4 h-4 text-[var(--lime-text)]" /> Priority squad matching &amp; waitlist jump</li>
              <li className="flex items-center gap-2"><Check className="w-4 h-4 text-[var(--lime-text)]" /> Advanced skill, reliability &amp; position filters</li>
              <li className="flex items-center gap-2"><Check className="w-4 h-4 text-[var(--lime-text)]" /> Unlimited recurring weekly games</li>
              <li className="flex items-center gap-2"><Check className="w-4 h-4 text-[var(--lime-text)]" /> Visible Pro badge across squads &amp; ladders</li>
            </ul>
            <Link to="/register" className="pp-btn-primary w-full text-sm">
              Try Pro in Demo
            </Link>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-4">
        <h2 className="font-headline text-3xl text-[var(--text)]">FREQUENTLY ASKED QUESTIONS</h2>
        <div className="space-y-2.5">
          {FAQS.map((f, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={f.q} className="pp-card overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  className="w-full p-4 text-left flex items-center justify-between gap-4 font-semibold text-sm text-[var(--text)]"
                >
                  <span>{f.q}</span>
                  <ChevronDown
                    className={`w-4 h-4 shrink-0 text-[var(--muted)] transition-transform ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-4 pb-4 text-sm text-[var(--muted)] border-t border-[var(--line)] pt-3">
                    {f.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      <PublicFooter />
    </div>
  );
}

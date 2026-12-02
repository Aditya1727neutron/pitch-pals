import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Sun, Moon, Menu, X, ArrowRight } from 'lucide-react';
import { PitchLogo } from './SportArt';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';

export function PublicNavbar() {
  const { theme, toggleTheme } = useTheme();
  const { user } = useAuth();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  const navLinks = [
    { label: 'How it works', to: '/#how-it-works' },
    { label: 'For venues', to: '/#for-venues' },
    { label: 'Judges Pitch', to: '/pitch' },
    { label: 'Demo Metrics', to: '/metrics' },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--line)] bg-[var(--bg)]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <Link to="/" className="flex items-center gap-2.5 shrink-0">
          <PitchLogo className="w-8 h-8" />
          <span className="font-headline text-xl tracking-tight text-[var(--text)]">PITCH PALS</span>
        </Link>

        <nav className="hidden lg:flex items-center gap-6 text-sm font-semibold text-[var(--muted)] whitespace-nowrap">
          {navLinks.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className={`hover:text-[var(--text)] transition-colors ${
                location.pathname === item.to ? 'text-[var(--lime-text)]' : ''
              }`}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
            className="p-2 rounded-lg border border-[var(--line)] text-[var(--muted)] hover:text-[var(--text)] hover:bg-[var(--raised)]"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          {user ? (
            <Link
              to={user.role === 'VENUE_OWNER' ? '/venue' : '/app'}
              className="pp-btn-primary text-sm py-2 px-4 whitespace-nowrap"
            >
              Open App <ArrowRight className="w-4 h-4" />
            </Link>
          ) : (
            <div className="hidden sm:flex items-center gap-2">
              <Link to="/login" className="pp-btn-secondary text-sm py-2 px-4 whitespace-nowrap">
                Sign in
              </Link>
              <Link to="/register" className="pp-btn-primary text-sm py-2 px-4 whitespace-nowrap">
                Join Squad
              </Link>
            </div>
          )}

          <button
            type="button"
            className="lg:hidden p-2 rounded-lg border border-[var(--line)] text-[var(--text)]"
            onClick={() => setMenuOpen((o) => !o)}
            aria-label="Toggle menu"
          >
            {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="lg:hidden border-t border-[var(--line)] bg-[var(--surface)] px-4 py-4 space-y-3">
          {navLinks.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              onClick={() => setMenuOpen(false)}
              className="block py-1.5 text-sm font-semibold text-[var(--text)]"
            >
              {item.label}
            </Link>
          ))}
          {!user && (
            <div className="pt-2 flex gap-2">
              <Link to="/login" onClick={() => setMenuOpen(false)} className="pp-btn-secondary flex-1 text-sm">
                Sign in
              </Link>
              <Link to="/register" onClick={() => setMenuOpen(false)} className="pp-btn-primary flex-1 text-sm">
                Join Squad
              </Link>
            </div>
          )}
        </div>
      )}
    </header>
  );
}

export function PublicFooter() {
  return (
    <footer className="border-t border-[var(--line)] bg-[var(--surface)] mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 md:grid-cols-4 gap-8">
        <div className="md:col-span-2 space-y-3">
          <div className="flex items-center gap-2.5">
            <PitchLogo className="w-8 h-8" />
            <span className="font-headline text-xl text-[var(--text)]">PITCH PALS</span>
          </div>
          <p className="text-sm text-[var(--muted)] max-w-md">
            Find Your Game. Find Your People. India&apos;s squad-first sports platform where teams fill
            before turfs lock — no more empty teams, no more missed games.
          </p>
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-[var(--raised)] border border-[var(--line)] text-[var(--muted)]">
              Team DEXSLAYERS (5 members)
            </span>
            <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-[var(--raised)] border border-[var(--line)] text-[var(--lime-text)]">
              Instagram: @pitch_palss
            </span>
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full border border-[var(--line)] text-[var(--muted)]">
              Prototype · demo data
            </span>
          </div>
        </div>

        <div className="space-y-2 text-sm">
          <p className="font-headline text-xs tracking-wider text-[var(--muted)]">PLATFORM</p>
          <Link to="/register" className="block text-[var(--text)] hover:text-[var(--lime-text)]">
            Create Player Account
          </Link>
          <Link to="/register?role=VENUE_OWNER" className="block text-[var(--text)] hover:text-[var(--lime-text)]">
            Partner Your Venue
          </Link>
          <Link to="/pitch" className="block text-[var(--text)] hover:text-[var(--lime-text)]">
            Why Pitch Pals (Judges)
          </Link>
          <Link to="/metrics" className="block text-[var(--text)] hover:text-[var(--lime-text)]">
            Live Demo Metrics
          </Link>
        </div>

        <div className="space-y-2 text-sm">
          <p className="font-headline text-xs tracking-wider text-[var(--muted)]">DEMO ACCESS</p>
          <p className="text-xs text-[var(--muted)]">Player: aarav@demo.pitchpals.app</p>
          <p className="text-xs text-[var(--muted)]">Partner: owner@demo.pitchpals.app</p>
          <p className="text-xs text-[var(--muted)]">Password: Demo@1234</p>
          <Link to="/login" className="inline-block pt-1 text-[var(--lime-text)] font-bold hover:underline">
            Launch 1-click Demo →
          </Link>
        </div>
      </div>
    </footer>
  );
}

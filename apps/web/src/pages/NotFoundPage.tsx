import React from 'react';
import { Link } from 'react-router-dom';
import { Flag, ArrowLeft } from 'lucide-react';
import { PublicNavbar } from '../components/PublicLayout';
import { HeroPitchLines } from '../components/SportArt';

export default function NotFoundPage() {
  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] pitch-grain flex flex-col">
      <PublicNavbar />
      <main className="flex-1 flex items-center justify-center px-4 py-16">
        <div className="pp-card max-w-lg w-full p-8 text-center space-y-5 relative overflow-hidden">
          <div className="opacity-20 absolute inset-0 pointer-events-none">
            <HeroPitchLines />
          </div>
          <div className="relative z-10 space-y-4">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-[var(--raised)] border border-[var(--line)] flex items-center justify-center text-[var(--amber)]">
              <Flag className="w-7 h-7" />
            </div>
            <p className="text-xs font-bold uppercase tracking-widest text-[var(--amber)]">
              404 · LINESMAN FLAG UP
            </p>
            <h1 className="font-headline text-4xl text-[var(--text)]">
              OFFSIDE! THAT PAGE WANDERED OUT OF BOUNDS.
            </h1>
            <p className="text-sm text-[var(--muted)]">
              Even our best striker couldn&apos;t reach this pass. Let&apos;s get you back onto the
              pitch.
            </p>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <Link to="/" className="pp-btn-secondary text-sm">
                <ArrowLeft className="w-4 h-4" /> Back to Home
              </Link>
              <Link to="/app" className="pp-btn-primary text-sm">
                Open Player App
              </Link>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

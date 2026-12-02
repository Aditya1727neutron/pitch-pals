import React from 'react';
import { ShieldCheck, Info } from 'lucide-react';

export function Avatar({
  name,
  color = '#B8F34A',
  size = 'md',
  isOnline,
}: {
  name: string;
  color?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  isOnline?: boolean;
}) {
  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');

  const sizeMap = {
    xs: 'w-7 h-7 text-[10px]',
    sm: 'w-8 h-8 text-xs',
    md: 'w-10 h-10 text-sm',
    lg: 'w-12 h-12 text-base',
    xl: 'w-16 h-16 text-xl',
  };

  return (
    <div className="relative inline-flex shrink-0">
      <div
        className={`${sizeMap[size]} rounded-full flex items-center justify-center font-bold select-none`}
        style={{
          backgroundColor: 'var(--raised)',
          color: 'var(--text)',
          border: `2px solid ${color}`,
        }}
        aria-label={name}
      >
        {initials || 'PP'}
      </div>
      {isOnline && (
        <span
          title="Online now"
          className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-[var(--lime)] border-2 border-[var(--surface)]"
        />
      )}
    </div>
  );
}

export function ProgressRing({
  value,
  max,
  size = 64,
  strokeWidth = 6,
  label,
  sublabel,
}: {
  value: number;
  max: number;
  size?: number;
  strokeWidth?: number;
  label?: string;
  sublabel?: string;
}) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  const r = (size - strokeWidth) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (pct / 100) * circ;

  return (
    <div className="inline-flex items-center gap-3">
      <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke="var(--line)"
            strokeWidth={strokeWidth}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke="var(--lime)"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circ}
            strokeDashoffset={offset}
            style={{ transition: 'stroke-dashoffset 400ms ease' }}
          />
        </svg>
        <span className="absolute text-xs font-extrabold text-[var(--text)]">
          {label ?? `${value}/${max}`}
        </span>
      </div>
      {sublabel && <span className="text-xs text-[var(--muted)]">{sublabel}</span>}
    </div>
  );
}

export function ReliabilityRing({
  score,
  size = 72,
  showTooltip = true,
}: {
  score: number;
  size?: number;
  showTooltip?: boolean;
}) {
  const strokeWidth = 6;
  const r = (size - strokeWidth) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (Math.min(100, Math.max(0, score)) / 100) * circ;
  const color = score >= 90 ? 'var(--lime)' : score >= 75 ? 'var(--amber)' : 'var(--red)';

  return (
    <div className="inline-flex items-center gap-2.5 group relative">
      <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--line)" strokeWidth={strokeWidth} />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke={color}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circ}
            strokeDashoffset={offset}
            style={{ transition: 'stroke-dashoffset 450ms ease' }}
          />
        </svg>
        <div className="absolute flex flex-col items-center leading-none">
          <span className="text-sm font-extrabold text-[var(--text)]">{score}%</span>
        </div>
      </div>
      {showTooltip && (
        <div className="relative">
          <button
            type="button"
            className="text-xs text-[var(--muted)] hover:text-[var(--text)] inline-flex items-center gap-1"
            aria-label="Reliability score formula"
          >
            <Info className="w-3.5 h-3.5" />
            <span>How it works</span>
          </button>
          <div className="hidden group-hover:block group-focus-within:block absolute left-0 top-6 z-30 w-64 pp-card p-3 text-xs text-[var(--muted)]">
            <p className="font-bold text-[var(--text)] mb-1">Reliability Score Formula</p>
            <p>45% Attendance + 30% On-Time Check-in + 25% Peer Ratings (−6 pts per no-show).</p>
          </div>
        </div>
      )}
    </div>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const s = status.toUpperCase();
  let bg = 'var(--raised)';
  let color = 'var(--text)';
  let border = 'var(--line)';
  let text = s.replace(/_/g, ' ');

  if (s === 'VENUE_CONFIRMED' || s === 'CONFIRMED' || s === 'CHARGED' || s === 'COMPLETED') {
    bg = 'var(--lime)';
    color = 'var(--lime-ink)';
    border = 'var(--lime)';
  } else if (s === 'SQUAD_FULL') {
    bg = 'color-mix(in srgb, var(--lime) 22%, transparent)';
    color = 'var(--lime-text)';
    border = 'var(--lime)';
  } else if (s === 'FILLING' || s === 'HELD' || s === 'WAITLIST') {
    bg = 'color-mix(in srgb, var(--amber) 18%, transparent)';
    color = 'var(--amber)';
    border = 'var(--amber)';
  } else if (s === 'CANCELLED' || s === 'REFUNDED') {
    bg = 'color-mix(in srgb, var(--red) 16%, transparent)';
    color = 'var(--red)';
    border = 'var(--red)';
  } else if (s === 'PLAYED') {
    bg = 'var(--raised)';
    color = 'var(--muted)';
    border = 'var(--line)';
  }

  return (
    <span
      className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wide"
      style={{ backgroundColor: bg, color, border: `1px solid ${border}` }}
    >
      {text}
    </span>
  );
}

export function VerifiedBadge({ label = 'Campus Verified' }: { label?: string }) {
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-[color-mix(in_srgb,var(--lime)_16%,transparent)] text-[var(--lime-text)] border border-[color-mix(in_srgb,var(--lime)_40%,transparent)]">
      <ShieldCheck className="w-3.5 h-3.5" />
      {label}
    </span>
  );
}

export function SkeletonCard({ lines = 3 }: { lines?: number }) {
  return (
    <div className="pp-card p-5 animate-pulse space-y-3">
      <div className="h-4 bg-[var(--raised)] rounded w-2/3" />
      {Array.from({ length: lines }).map((_, i) => (
        <div key={i} className="h-3 bg-[var(--raised)] rounded" style={{ width: `${90 - i * 15}%` }} />
      ))}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="pp-card p-8 text-center flex flex-col items-center justify-center max-w-md mx-auto">
      <div className="w-12 h-12 rounded-xl bg-[var(--raised)] border border-[var(--line)] flex items-center justify-center text-[var(--lime-text)] mb-4">
        {icon}
      </div>
      <h3 className="font-headline text-lg text-[var(--text)] mb-1">{title}</h3>
      <p className="text-sm text-[var(--muted)] mb-5">{description}</p>
      {action}
    </div>
  );
}

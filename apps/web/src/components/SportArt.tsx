import React from 'react';

/**
 * Custom thin pitch/court line-art SVG motifs and sport illustrations.
 * Zero external image hotlinks, zero purple/neon blobs.
 */

export function PitchLogo({ className = 'w-8 h-8' }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} fill="none" aria-hidden="true">
      <rect x="2" y="2" width="36" height="36" rx="10" fill="var(--lime)" />
      <rect x="7" y="9" width="26" height="22" rx="2" stroke="#0E1A2B" strokeWidth="2.2" />
      <line x1="20" y1="9" x2="20" y2="31" stroke="#0E1A2B" strokeWidth="2" />
      <circle cx="20" cy="20" r="4.5" stroke="#0E1A2B" strokeWidth="2" />
      <circle cx="20" cy="20" r="1.5" fill="#0E1A2B" />
    </svg>
  );
}

export function PitchLineDivider({ className = 'w-full h-10' }: { className?: string }) {
  return (
    <svg viewBox="0 0 1200 48" className={className} fill="none" preserveAspectRatio="none" aria-hidden="true">
      <line x1="0" y1="24" x2="1200" y2="24" stroke="var(--line)" strokeWidth="1.5" />
      <circle cx="600" cy="24" r="18" stroke="var(--line)" strokeWidth="1.5" fill="var(--bg)" />
      <circle cx="600" cy="24" r="3" fill="var(--lime)" />
      <path d="M 40 8 A 20 20 0 0 1 40 40" stroke="var(--line)" strokeWidth="1.5" />
      <path d="M 1160 8 A 20 20 0 0 0 1160 40" stroke="var(--line)" strokeWidth="1.5" />
    </svg>
  );
}

export function HeroPitchLines() {
  return (
    <svg
      viewBox="0 0 600 420"
      className="w-full h-full pointer-events-none select-none"
      fill="none"
      aria-hidden="true"
    >
      <rect x="24" y="24" width="552" height="372" rx="14" stroke="var(--line)" strokeWidth="1.5" />
      <line x1="300" y1="24" x2="300" y2="396" stroke="var(--line)" strokeWidth="1.5" />
      <circle cx="300" cy="210" r="64" stroke="var(--line)" strokeWidth="1.5" />
      <circle cx="300" cy="210" r="5" fill="var(--lime)" />
      <rect x="24" y="122" width="76" height="176" stroke="var(--line)" strokeWidth="1.5" />
      <path d="M 100 156 A 48 48 0 0 1 100 264" stroke="var(--line)" strokeWidth="1.5" />
      <rect x="500" y="122" width="76" height="176" stroke="var(--line)" strokeWidth="1.5" />
      <path d="M 500 156 A 48 48 0 0 0 500 264" stroke="var(--line)" strokeWidth="1.5" />
    </svg>
  );
}

export function VenueCourtIllustration({
  sport,
  className = 'w-full h-36',
}: {
  sport: string;
  className?: string;
}) {
  const s = sport.toLowerCase();
  if (s.includes('badminton') || s.includes('tennis') || s.includes('padel')) {
    return (
      <svg viewBox="0 0 320 140" className={className} fill="none" aria-hidden="true">
        <rect width="320" height="140" fill="var(--raised)" />
        <rect x="28" y="20" width="264" height="100" stroke="var(--lime)" strokeOpacity="0.6" strokeWidth="2" />
        <rect x="28" y="32" width="264" height="76" stroke="var(--muted)" strokeOpacity="0.45" strokeWidth="1.2" />
        <line x1="160" y1="14" x2="160" y2="126" stroke="var(--text)" strokeWidth="2" strokeDasharray="4 3" />
        <line x1="92" y1="20" x2="92" y2="120" stroke="var(--muted)" strokeOpacity="0.5" strokeWidth="1.5" />
        <line x1="228" y1="20" x2="228" y2="120" stroke="var(--muted)" strokeOpacity="0.5" strokeWidth="1.5" />
        <line x1="28" y1="70" x2="92" y2="70" stroke="var(--muted)" strokeOpacity="0.5" strokeWidth="1.5" />
        <line x1="228" y1="70" x2="292" y2="70" stroke="var(--muted)" strokeOpacity="0.5" strokeWidth="1.5" />
      </svg>
    );
  }
  if (s.includes('basketball') || s.includes('volleyball')) {
    return (
      <svg viewBox="0 0 320 140" className={className} fill="none" aria-hidden="true">
        <rect width="320" height="140" fill="var(--raised)" />
        <rect x="24" y="18" width="272" height="104" rx="4" stroke="var(--amber)" strokeOpacity="0.65" strokeWidth="2" />
        <line x1="160" y1="18" x2="160" y2="122" stroke="var(--muted)" strokeOpacity="0.5" strokeWidth="1.5" />
        <circle cx="160" cy="70" r="22" stroke="var(--lime)" strokeOpacity="0.7" strokeWidth="2" />
        <path d="M 24 38 C 68 38 68 102 24 102" stroke="var(--muted)" strokeOpacity="0.55" strokeWidth="1.5" />
        <path d="M 296 38 C 252 38 252 102 296 102" stroke="var(--muted)" strokeOpacity="0.55" strokeWidth="1.5" />
        <circle cx="38" cy="70" r="5" stroke="var(--amber)" strokeWidth="2" />
        <circle cx="282" cy="70" r="5" stroke="var(--amber)" strokeWidth="2" />
      </svg>
    );
  }
  if (s.includes('cricket')) {
    return (
      <svg viewBox="0 0 320 140" className={className} fill="none" aria-hidden="true">
        <rect width="320" height="140" fill="var(--raised)" />
        <ellipse cx="160" cy="70" rx="134" ry="54" stroke="var(--lime)" strokeOpacity="0.55" strokeWidth="2" />
        <ellipse cx="160" cy="70" rx="88" ry="34" stroke="var(--muted)" strokeOpacity="0.4" strokeDasharray="5 4" strokeWidth="1.2" />
        <rect x="116" y="58" width="88" height="24" rx="2" stroke="var(--amber)" strokeOpacity="0.7" strokeWidth="1.5" />
        <line x1="128" y1="54" x2="128" y2="86" stroke="var(--text)" strokeOpacity="0.7" strokeWidth="1.5" />
        <line x1="192" y1="54" x2="192" y2="86" stroke="var(--text)" strokeOpacity="0.7" strokeWidth="1.5" />
      </svg>
    );
  }
  if (s.includes('table tennis')) {
    return (
      <svg viewBox="0 0 320 140" className={className} fill="none" aria-hidden="true">
        <rect width="320" height="140" fill="var(--raised)" />
        <rect x="52" y="24" width="216" height="92" rx="4" stroke="var(--lime)" strokeOpacity="0.7" strokeWidth="2" />
        <line x1="52" y1="70" x2="268" y2="70" stroke="var(--muted)" strokeOpacity="0.5" strokeWidth="1.5" />
        <line x1="160" y1="16" x2="160" y2="124" stroke="var(--text)" strokeWidth="2.5" strokeDasharray="3 3" />
        <circle cx="212" cy="52" r="5" fill="var(--amber)" />
      </svg>
    );
  }
  // Football turf default
  return (
    <svg viewBox="0 0 320 140" className={className} fill="none" aria-hidden="true">
      <rect width="320" height="140" fill="var(--raised)" />
      {[0, 1, 2, 3, 4, 5].map((stripe) => (
        <rect
          key={stripe}
          x={20 + stripe * 46}
          y="18"
          width="23"
          height="104"
          fill="var(--lime)"
          fillOpacity="0.045"
        />
      ))}
      <rect x="20" y="18" width="280" height="104" rx="6" stroke="var(--lime)" strokeOpacity="0.7" strokeWidth="2" />
      <line x1="160" y1="18" x2="160" y2="122" stroke="var(--lime)" strokeOpacity="0.45" strokeWidth="1.5" />
      <circle cx="160" cy="70" r="24" stroke="var(--lime)" strokeOpacity="0.55" strokeWidth="1.5" />
      <circle cx="160" cy="70" r="3" fill="var(--lime)" />
      <rect x="20" y="42" width="34" height="56" stroke="var(--lime)" strokeOpacity="0.5" strokeWidth="1.5" />
      <rect x="266" y="42" width="34" height="56" stroke="var(--lime)" strokeOpacity="0.5" strokeWidth="1.5" />
    </svg>
  );
}

export function SquadCrestSvg({
  crest,
  className = 'w-9 h-9',
}: {
  crest: string;
  className?: string;
}) {
  switch (crest) {
    case 'bolt':
      return (
        <svg viewBox="0 0 36 36" className={className} fill="none" aria-hidden="true">
          <circle cx="18" cy="18" r="16" fill="var(--raised)" stroke="var(--lime)" strokeWidth="2" />
          <path d="M20 7L11 20H18L16 29L25 16H18L20 7Z" fill="var(--lime)" />
        </svg>
      );
    case 'wing':
      return (
        <svg viewBox="0 0 36 36" className={className} fill="none" aria-hidden="true">
          <rect x="3" y="3" width="30" height="30" rx="9" fill="var(--raised)" stroke="var(--lime)" strokeWidth="2" />
          <path d="M9 22C13 13 21 10 27 10C25 16 21 20 14 23L9 22Z" fill="var(--lime)" />
        </svg>
      );
    case 'crown':
      return (
        <svg viewBox="0 0 36 36" className={className} fill="none" aria-hidden="true">
          <polygon points="18,3 33,12 28,31 8,31 3,12" fill="var(--raised)" stroke="var(--amber)" strokeWidth="2" />
          <path d="M10 24L12 13L18 18L24 13L26 24H10Z" fill="var(--amber)" />
        </svg>
      );
    case 'diamond':
      return (
        <svg viewBox="0 0 36 36" className={className} fill="none" aria-hidden="true">
          <polygon points="18,2 34,18 18,34 2,18" fill="var(--raised)" stroke="var(--lime)" strokeWidth="2" />
          <circle cx="18" cy="18" r="5" fill="var(--lime)" />
        </svg>
      );
    case 'torch':
      return (
        <svg viewBox="0 0 36 36" className={className} fill="none" aria-hidden="true">
          <circle cx="18" cy="18" r="16" fill="var(--raised)" stroke="var(--amber)" strokeWidth="2" />
          <path d="M18 8C21 12 22 15 18 19C14 15 15 12 18 8Z" fill="var(--lime)" />
          <rect x="16" y="20" width="4" height="9" rx="1.5" fill="var(--text)" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 36 36" className={className} fill="none" aria-hidden="true">
          <path
            d="M18 3L31 8V18C31 25.5 25.4 30.8 18 33C10.6 30.8 5 25.5 5 18V8L18 3Z"
            fill="var(--raised)"
            stroke="var(--lime)"
            strokeWidth="2"
          />
          <circle cx="18" cy="17" r="5" stroke="var(--lime)" strokeWidth="2" />
        </svg>
      );
  }
}

export function BookingQrSvg({ code }: { code: string }) {
  // Deterministic geometric SVG QR-style pass pattern from booking code
  const cells: boolean[] = [];
  let h = 17;
  for (let i = 0; i < code.length; i++) {
    h = (h * 33 + code.charCodeAt(i)) % 9973;
  }
  for (let i = 0; i < 49; i++) {
    cells.push(((h + i * 73) % 7) > 2);
  }
  return (
    <svg viewBox="0 0 90 90" className="w-24 h-24 rounded-lg bg-[#F3F5EE] p-2" aria-label={`Booking QR for ${code}`}>
      <rect x="4" y="4" width="20" height="20" fill="none" stroke="#0E1A2B" strokeWidth="3" />
      <rect x="10" y="10" width="8" height="8" fill="#0E1A2B" />
      <rect x="66" y="4" width="20" height="20" fill="none" stroke="#0E1A2B" strokeWidth="3" />
      <rect x="72" y="10" width="8" height="8" fill="#0E1A2B" />
      <rect x="4" y="66" width="20" height="20" fill="none" stroke="#0E1A2B" strokeWidth="3" />
      <rect x="10" y="72" width="8" height="8" fill="#0E1A2B" />
      {cells.map((on, idx) => {
        if (!on) return null;
        const r = Math.floor(idx / 7);
        const c = idx % 7;
        if ((r < 3 && c < 3) || (r < 3 && c > 3) || (r > 3 && c < 3)) return null;
        return <rect key={idx} x={14 + c * 9} y={14 + r * 9} width="7" height="7" fill="#0E1A2B" />;
      })}
    </svg>
  );
}

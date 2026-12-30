// Line-art HUD icons. Hand-rolled inline SVG (no icon dependency, matching
// the project's zero-dependency rule). All draw with `currentColor` so the
// colour comes from CSS, and share one 24x24 viewBox so they optically match
// at any size.

import { PixelIcon } from './ui/PixelIcon';
import { COIN_SMALL, COIN_COLORS } from './ui/pixelIcons';

type P = { className?: string; title?: string };

const base = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.5,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
};

export function SunIcon({ className }: P) {
  return (
    <svg {...base} className={className}>
      <circle cx="12" cy="12" r="4.2" />
      {/* 8 rays */}
      {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => {
        const a = (deg * Math.PI) / 180;
        return (
          <line
            key={deg}
            x1={12 + Math.cos(a) * 6.6}
            y1={12 + Math.sin(a) * 6.6}
            x2={12 + Math.cos(a) * 9}
            y2={12 + Math.sin(a) * 9}
          />
        );
      })}
    </svg>
  );
}

export function MoonIcon({ className }: P) {
  return (
    <svg {...base} className={className}>
      <path d="M20.5 13.2A8.4 8.4 0 1 1 10.8 3.5a6.6 6.6 0 0 0 9.7 9.7z" />
    </svg>
  );
}

// The gear / bag / hand line-art icons that used to live here are gone: the
// HUD orbit menu now uses the glyph-art SVGs in src/assets instead, and
// nothing else referenced them.

export function SaveIcon({ className }: P) {
  return (
    <svg {...base} className={className}>
      {/* floppy-disk body with a clipped corner, a label window, a write-slot */}
      <path d="M4.5 4.5h12l3 3v12h-15z" />
      <path d="M7.5 4.5v6h7.5v-6" />
      <path d="M7.5 20v-6h9v6" />
    </svg>
  );
}

export function CheckIcon({ className }: P) {
  return (
    <svg {...base} className={className}>
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  );
}

// the floppy disk with an arrow out of it: saves, then leaves
export function SaveExitIcon({ className }: P) {
  return (
    <svg {...base} className={className}>
      <path d="M19.5 12v-4.5l-3-3h-12v15h7" />
      <path d="M7.5 4.5v6h7.5v-6" />
      <path d="M14.5 17.5h7M18.7 14.7l2.8 2.8-2.8 2.8" />
    </svg>
  );
}

// the HUD's coin: the same gold clover coin as the UI's (ui/pixelIcons.ts)
export function CoinIcon({ className }: P) {
  return <PixelIcon map={COIN_SMALL} colors={COIN_COLORS} px={1} className={className} />;
}

export function KeysIcon({ className }: P) {
  return (
    <svg {...base} className={className}>
      {/* a small keyboard: body, two rows of keys, a space bar */}
      <rect x="3" y="6.5" width="18" height="11" rx="1.5" />
      <path d="M6.5 10h1M10 10h1M13.5 10h1M17 10h.5M6.5 13h1M17 13h.5M10 14h4" />
    </svg>
  );
}

export function SlidersIcon({ className }: P) {
  return (
    <svg {...base} className={className}>
      {/* three sliders with their knobs at different settings */}
      <path d="M4 7h16M4 12h16M4 17h16" />
      <circle cx="9" cy="7" r="1.8" fill="currentColor" />
      <circle cx="15" cy="12" r="1.8" fill="currentColor" />
      <circle cx="7" cy="17" r="1.8" fill="currentColor" />
    </svg>
  );
}

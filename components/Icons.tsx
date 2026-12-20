// Small arrow icons used across the site. They take the text color of whatever they sit in.
type IconProps = { size?: number; className?: string };

const base = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.6,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
};

export function ArrowUpRight({ size = 16, className }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" className={className} {...base}>
      <path d="M4 12L12 4M5.5 4H12v6.5" />
    </svg>
  );
}

export function ArrowLeft({ size = 18, className }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" className={className} {...base}>
      <path d="M13 8H3M7 4L3 8l4 4" />
    </svg>
  );
}

export function ArrowRight({ size = 18, className }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" className={className} {...base}>
      <path d="M3 8h10M9 4l4 4-4 4" />
    </svg>
  );
}

// The "HM" monogram next to the name in the top bar.
export function Monogram({ className }: { className?: string }) {
  return (
    <svg width="38" height="26" viewBox="0 0 38 26" className={className} fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="miter" aria-hidden>
      <path d="M3 2v22M15 2v22M3 13h12" />
      <path d="M21 24V2l7 12 7-12v22" />
    </svg>
  );
}

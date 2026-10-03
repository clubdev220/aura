export function WeavePattern({ className = "", opacity = 0.12 }: { className?: string; opacity?: number }) {
  return (
    <svg
      aria-hidden
      className={`pointer-events-none absolute inset-0 h-full w-full ${className}`}
      style={{ opacity }}
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <pattern id="aura-weave" width="64" height="64" patternUnits="userSpaceOnUse">
          <path d="M32 0 L64 32 L32 64 L0 32 Z" fill="none" stroke="currentColor" strokeWidth="1" />
          <circle cx="32" cy="32" r="3" fill="currentColor" />
          <path d="M0 0 L8 8 M56 0 L64 8 M0 64 L8 56 M56 64 L64 56" stroke="currentColor" strokeWidth="1" />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#aura-weave)" />
    </svg>
  );
}

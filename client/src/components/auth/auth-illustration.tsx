export function AuthIllustration() {
  return (
    <div
      aria-hidden="true"
      className="relative order-first h-48 overflow-hidden rounded-card bg-canvas lg:order-none lg:h-full lg:min-h-[420px]"
    >
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(120% 90% at 15% 15%, var(--tone-blue) 0%, transparent 55%), radial-gradient(100% 80% at 85% 25%, var(--primary) 0%, transparent 50%), radial-gradient(120% 100% at 70% 90%, var(--tone-orange) 0%, transparent 55%)',
          opacity: 0.25,
        }}
      />
      <svg
        className="absolute inset-0 h-full w-full"
        viewBox="0 0 400 400"
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <filter id="auth-illustration-blur" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="28" />
          </filter>
        </defs>
        <g filter="url(#auth-illustration-blur)">
          <circle cx="90" cy="110" r="90" fill="var(--tone-blue)" opacity="0.55" />
          <circle cx="310" cy="90" r="70" fill="var(--primary)" opacity="0.6" />
          <ellipse cx="260" cy="300" rx="140" ry="100" fill="var(--tone-orange)" opacity="0.5" />
          <circle cx="80" cy="320" r="60" fill="var(--tone-blue)" opacity="0.4" />
        </g>
        <g>
          <circle cx="200" cy="200" r="4" fill="var(--surface)" opacity="0.7" />
          <circle cx="150" cy="150" r="3" fill="var(--surface)" opacity="0.5" />
          <circle cx="260" cy="230" r="3" fill="var(--surface)" opacity="0.5" />
        </g>
      </svg>
    </div>
  );
}

// Silent hairline-style backdrop for the auth pages: a drifting honeycomb with
// riders heading to one pickup pin. CSS keyframes only, so it stays a server component.

const PICKUP = { x: "82%", y: "56%" };

// Kept to the edges and below the heading so the routes run behind the form card.
const RIDERS = [
  { x: "8%", y: "80%" },
  { x: "93%", y: "18%" },
  { x: "68%", y: "91%" },
  { x: "94%", y: "84%" },
];

export function AuthBackground() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden text-ink/[0.10]" aria-hidden>
      <svg className="h-full w-full">
        <defs>
          {/* Pointy-top honeycomb, one 48x84 repeat. The keyframe translate must match it. */}
          <pattern id="auth-hex" width="48" height="84" patternUnits="userSpaceOnUse">
            <path
              d="M24 0 L48 14 V42 L24 56 L0 42 V14 Z M24 56 V84"
              fill="none"
              stroke="currentColor"
              strokeWidth="1"
            />
          </pattern>
        </defs>

        <rect className="auth-hex-drift" width="200%" height="200%" fill="url(#auth-hex)" />

        <g className="text-ink/40" stroke="currentColor" strokeWidth="1">
          {RIDERS.map((r) => (
            <g key={`${r.x}-${r.y}`}>
              <line className="auth-dash" x1={r.x} y1={r.y} x2={PICKUP.x} y2={PICKUP.y} strokeDasharray="4 4" />
              <circle cx={r.x} cy={r.y} r="3.5" fill="currentColor" />
            </g>
          ))}
          <circle cx={PICKUP.x} cy={PICKUP.y} r="6" fill="currentColor" />
          <circle className="auth-ring" cx={PICKUP.x} cy={PICKUP.y} r="20" fill="none" />
        </g>
      </svg>

      <style>{`
        @keyframes auth-hex-drift { to { transform: translate(-48px, -84px); } }
        @keyframes auth-dash { to { stroke-dashoffset: -32; } }
        @keyframes auth-ring {
          from { transform: scale(0.9); opacity: 0.6; }
          to { transform: scale(1.1); opacity: 0; }
        }
        .auth-hex-drift { animation: auth-hex-drift 40s linear infinite; }
        .auth-dash { animation: auth-dash 6s linear infinite; }
        .auth-ring {
          transform-box: fill-box;
          transform-origin: center;
          animation: auth-ring 3s ease-in-out infinite;
        }
        @media (prefers-reduced-motion: reduce) {
          .auth-hex-drift, .auth-dash, .auth-ring { animation: none; }
        }
      `}</style>
    </div>
  );
}

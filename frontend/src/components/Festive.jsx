// Christmas decorations for the home page (see utils/festive.js for when they show).
import "../Style/Festive.css";

const FLAKES = Array.from({ length: 42 }, (_, i) => {
  // Spread evenly but irregularly, without randomness (same on every render).
  const duration = 9 + ((i * 7) % 10);
  return {
    left: `${((i * 61.8) % 100).toFixed(2)}%`,
    size: `${3 + ((i * 5) % 5)}px`,
    duration: `${duration}s`,
    delay: `-${((i * 2.3) % duration).toFixed(1)}s`,
    drift: `${((i % 7) - 3) * 14}px`,
    opacity: (0.55 + ((i * 3) % 5) / 10).toFixed(2),
  };
});

// Gentle snowfall over the area it is placed in.
export function Snowfall() {
  return (
    <div className="xmas-snow" aria-hidden="true">
      {FLAKES.map((flake, i) => (
        <span
          key={i}
          style={{
            left: flake.left,
            width: flake.size,
            height: flake.size,
            opacity: flake.opacity,
            animationDuration: flake.duration,
            animationDelay: flake.delay,
            "--drift": flake.drift,
          }}
        />
      ))}
    </div>
  );
}

const BULB_COLORS = ["red", "gold", "green", "lime", "gold"];

// A string of twinkling holiday lights.
export function HolidayLights({ count = 28, className = "" }) {
  return (
    <div className={`xmas-lights ${className}`} aria-hidden="true">
      <svg className="xmas-lights-wire" viewBox="0 0 1000 30" preserveAspectRatio="none">
        <path
          d={Array.from({ length: 10 }, (_, i) => `${i === 0 ? "M0 4" : ""} Q${i * 100 + 50} 26 ${(i + 1) * 100} 4`).join(" ")}
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      <div className="xmas-bulbs">
        {Array.from({ length: count }, (_, i) => (
          <span key={i} className={`xmas-bulb xmas-bulb-${BULB_COLORS[i % BULB_COLORS.length]}`} style={{ animationDelay: `${(i % 6) * 0.35}s` }} />
        ))}
      </div>
    </div>
  );
}

// Hanging baubles for the gift banner.
export function Baubles() {
  const items = [
    { x: 12, len: 46, r: 17, color: "#e8433a" },
    { x: 46, len: 82, r: 22, color: "#b7f34a" },
    { x: 84, len: 30, r: 14, color: "#f5c451" },
    { x: 118, len: 64, r: 19, color: "#2fb36b" },
  ];
  return (
    <svg className="xmas-baubles" viewBox="0 0 140 130" aria-hidden="true">
      {items.map((b) => (
        <g key={b.x}>
          <line x1={b.x} y1="0" x2={b.x} y2={b.len} stroke="rgba(255,255,255,.35)" strokeWidth="1" />
          <rect x={b.x - 4} y={b.len - 2} width="8" height="6" rx="1.5" fill="#d9c27a" />
          <circle cx={b.x} cy={b.len + 4 + b.r} r={b.r} fill={b.color} />
          <circle cx={b.x - b.r * 0.35} cy={b.len + 4 + b.r * 0.6} r={b.r * 0.28} fill="rgba(255,255,255,.45)" />
        </g>
      ))}
    </svg>
  );
}

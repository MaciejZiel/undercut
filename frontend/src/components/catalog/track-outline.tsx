import { ViewTransition } from "react";

type Outline = { width: number; height: number; points: number[][]; marker?: boolean };

const PAD = 40;
/** How much faster than real time the dot runs: a 1:36 record lap takes about ten seconds. */
export const RACER_SPEED = 10;

type Variant = "hero" | "mark";

/** Team-like colours for the cars; the order is shuffled per circuit. */
const CAR_COLORS = ["#3671c6", "#e8002d", "#27f4d2", "#ff8000", "#229971", "#64c4ff", "#6692ff", "#b6babd", "#ffd400", "#ff87bc"];
const CARS = 8;
const LAUNCH_AFTER = 2.8;
const LAUNCH_EVERY = 0.55;

function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Small deterministic generator, so a circuit always gets the same field. */
function random(seed: number): () => number {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export type Car = { color: string; pace: number };

/** The field of one circuit: eight cars in their own colours, each a little faster or slower than the next. */
export function carsFor(seed: string): Car[] {
  const rnd = random(hash(seed));
  const colors = [...CAR_COLORS].sort(() => rnd() - 0.5).slice(0, CARS);
  return colors.map((color) => ({ color, pace: 1 + (rnd() - 0.5) * 0.05 }));
}

// Stroke widths as a share of the drawing's longest side, so the line keeps its weight at every size.
const STROKE = { hero: { line: 0.0075, casing: 0.034 }, mark: { line: 0.045, casing: 0 } } as const;

/** Long exposure: a bright head and a fading tail, as fractions of one lap, drawn from the tail up. */
const TRAIL = [
  { length: 0.09, width: 0.016, stroke: "var(--trail)", opacity: 0.4 },
  { length: 0.04, width: 0.011, stroke: "var(--accent)", opacity: 0.8 },
  { length: 0.012, width: 0.008, stroke: "#fff4d6", opacity: 1 },
] as const;

/**
 * The racing line of one lap, drawn from OpenF1 car positions. `hero` is a large line on a tarmac
 * casing with the start and finish line marked; `mark` is a small line for headings.
 * With `trail`, one car runs the lap as a long-exposure streak instead of the field of cars.
 * Without an outline nothing is drawn: no placeholder pretends to be the track.
 */
export function TrackOutline({
  outline,
  name,
  variant = "hero",
  className = "",
  lapMs = null,
  speed = RACER_SPEED,
  seed = null,
  trail = false,
}: {
  outline: Outline;
  name: string;
  variant?: Variant;
  className?: string;
  /** Lap record in milliseconds: a dot then runs the lap at that pace, `speed` times faster. */
  lapMs?: number | null;
  speed?: number;
  /** Circuit slug: gives the circuit its own field of cars running the line. Without it no car is drawn. */
  seed?: string | null;
  /** Home page: a light streak runs the lap at the record pace instead of the cars. */
  trail?: boolean;
}) {
  const width = outline.width + PAD * 2;
  const height = outline.height + PAD * 2;
  const pts = outline.points.map(([x, y]) => [x + PAD, y + PAD]);
  if (pts.length < 3) return null;
  const path = `M${pts.map(([x, y]) => `${x},${y}`).join(" L")}Z`;
  const [sx, sy] = pts[0];
  const [nx, ny] = pts[1];
  const angle = (Math.atan2(ny - sy, nx - sx) * 180) / Math.PI;
  const side = Math.max(width, height);
  const s = STROKE[variant];
  const lap = Math.max(3, (lapMs ?? 88_000) / 1000 / speed);
  const svg = (
    <svg
      role="img"
      aria-label={`Outline of ${name}`}
      viewBox={`0 0 ${width} ${height}`}
      className={`h-auto ${className}`}
      preserveAspectRatio="xMidYMid meet"
    >
      {variant === "hero" && (
        <path
          d={path}
          fill="none"
          stroke="var(--surface-2)"
          strokeWidth={side * s.casing}
          strokeLinejoin="round"
          strokeLinecap="round"
          className="fade-in"
        />
      )}
      <path
        d={path}
        pathLength={1}
        fill="none"
        stroke={variant === "hero" ? "var(--line-strong)" : "var(--fg)"}
        strokeWidth={side * s.line}
        strokeLinejoin="round"
        strokeLinecap="round"
        className={variant === "hero" ? "draw" : "draw-quick"}
      />
      {variant === "hero" && trail && (
        // SMIL, so the streak needs no script; it starts once the line is drawn and is hidden for reduced motion.
        <g className="racer" aria-hidden="true" opacity={0} fill="none" strokeLinecap="round" strokeLinejoin="round">
          <set attributeName="opacity" to={1} begin={`${LAUNCH_AFTER}s`} fill="freeze" />
          {TRAIL.map((t) => (
            <path
              key={t.length}
              d={path}
              pathLength={1}
              stroke={t.stroke}
              strokeOpacity={t.opacity}
              strokeWidth={side * t.width}
              strokeDasharray={`${t.length} ${1 - t.length}`}
            >
              {/* Every layer ends at the same head point, so the tail trails behind it. */}
              <animate
                attributeName="stroke-dashoffset"
                from={t.length}
                to={t.length - 1}
                dur={`${lap.toFixed(2)}s`}
                begin={`${LAUNCH_AFTER}s`}
                repeatCount="indefinite"
              />
            </path>
          ))}
        </g>
      )}
      {variant === "hero" && seed && !trail && (
        // SMIL, so the cars need no script; they appear once the line is drawn and are hidden for reduced motion.
        <g className="racer" aria-hidden="true">
          {carsFor(seed).map((car, index) => {
            // The line is drawn first (about 2.5 s), then the cars leave the start one after another.
            const begin = `${(LAUNCH_AFTER + index * LAUNCH_EVERY).toFixed(2)}s`;
            return (
              <g key={car.color} opacity={0}>
                <set attributeName="opacity" to={1} begin={begin} fill="freeze" />
                <circle r={side * 0.02} fill={car.color} opacity={0.2} />
                <circle r={side * 0.0105} fill={car.color} stroke="var(--bg)" strokeWidth={side * 0.0035} />
                <animateMotion path={path} dur={`${(lap * car.pace).toFixed(2)}s`} begin={begin} repeatCount="indefinite" calcMode="paced" />
              </g>
            );
          })}
        </g>
      )}
      {variant === "hero" && outline.marker !== false && (
        <g transform={`translate(${sx} ${sy}) rotate(${angle + 90})`} className="appear-late">
          <rect x={-side * 0.02} y={-side * 0.005} width={side * 0.04} height={side * 0.01} fill="var(--flag)" stroke="var(--bg)" strokeWidth={side * 0.002} />
        </g>
      )}
    </svg>
  );
  // The same circuit drawn on the home page and on its own page morphs from one place to the other.
  if (variant !== "hero" || !seed) return svg;
  return (
    <ViewTransition name={`track-${seed}`} share="morph" default="none">
      {svg}
    </ViewTransition>
  );
}

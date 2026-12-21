import { memo, useMemo } from "react";
import { PARTICLE_COUNTS, type Intensity, type SeasonalTheme } from "@/lib/seasonalEffects";
import { cn } from "@/lib/utils";

/** Small repeatable random generator so particles keep their places between renders. */
const seeded = (seed: number) => () => {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
};

type Piece = { kind: string; left: number; top?: number; size: number; duration: number; delay: number; drift: number; opacity: number };

const range = (r: () => number, min: number, max: number) => min + r() * (max - min);

const buildPieces = (theme: SeasonalTheme, count: number): Piece[] => {
  const r = seeded(theme.length * 7919 + count * 31);
  const piece = (kind: string, size: [number, number], duration: [number, number], opacity: [number, number], drift = 0, placed = false): Piece => {
    const d = range(r, duration[0], duration[1]);
    return {
      kind, left: range(r, 1, 99), top: placed ? range(r, 6, 92) : undefined, size: range(r, size[0], size[1]),
      duration: d, delay: -range(r, 0, d), drift: range(r, -drift, drift), opacity: range(r, opacity[0], opacity[1]),
    };
  };
  const many = (n: number, make: () => Piece) => Array.from({ length: Math.max(0, Math.round(n)) }, make);
  switch (theme) {
    case "rain":
      return many(count, () => piece("rain", [12, 22], [0.9, 1.6], [0.25, 0.5]));
    case "snow":
      return many(count, () => piece("snow", [4, 9], [9, 17], [0.55, 0.9], 28));
    case "thingyan":
      return [
        ...many(count * 0.65, () => piece("drop", [5, 9], [2.6, 4.6], [0.4, 0.7], 12)),
        ...many(count * 0.35, () => piece("ripple", [34, 70], [3.5, 6], [0.35, 0.55], 0, true)),
      ];
    case "thadingyut":
      return [
        // Far lanterns first so the big, near ones float in front of them.
        ...many(count * 0.3, () => piece("lanternfar", [10, 17], [30, 44], [0.55, 0.75], 14)),
        ...many(count * 0.3, () => piece("lantern", [26, 44], [18, 28], [0.85, 1], 26)),
        ...many(count * 0.2, () => piece("confetti", [5, 9], [11, 18], [0.45, 0.7], 46)),
        ...many(count * 0.2, () => piece("gold", [3, 6], [5, 9], [0.5, 0.9], 0, true)),
      ];
    case "tazaungdaing":
      return [
        ...many(count * 0.4, () => piece("balloon", [20, 32], [20, 32], [0.75, 0.95], 34)),
        ...many(count * 0.6, () => piece("star", [3, 5], [3, 6], [0.5, 0.9], 0, true)),
      ];
    case "new_year":
      return [
        ...many(count * 0.6, () => piece("petal", [9, 15], [9, 15], [0.6, 0.9], 40)),
        ...many(count * 0.4, () => piece("gold", [3, 5], [5, 9], [0.45, 0.8], 0, true)),
      ];
    default:
      return many(count, () => piece("mote", [5, 9], [20, 34], [0.18, 0.3], 30));
  }
};

const CROWD = [305, 322, 338, 352, 371, 389, 412, 430, 448, 462, 481, 503, 522, 540, 575, 592, 610];

/** Faint festival-night skyline (pagoda, tiered hall, roofs, crowd) along the bottom edge. */
const ThadingyutSkyline = () => (
  <div className="sfx-skyline">
    <svg viewBox="0 0 1000 200" preserveAspectRatio="xMidYMax slice">
      <g className="sfx-skyline-shape">
        <rect x="0" y="186" width="1000" height="14" />
        <path d="M0 186V160l40-22 40 22v-8l34-18 34 18v34ZM1000 186v-30l-46-26-40 24-34-16-40 22v26Z" />
        <g transform="translate(160 31.3) scale(0.85)">
          <path d="M0 182V152l35-20 35 20v30ZM70 182v-22l30-14 25 14v22Z" />
          <path d="M190 20l4 40h-8ZM160 78l30-20 30 20h-8v12h-44V78ZM146 112l44-26 44 26h-10v14h-68v-14ZM130 150l60-30 60 30h-12v32h-96v-32Z" />
          <path d="M400 30l4 40c4 25 14 35 20 55 8 20 28 25 38 57H338c10-32 30-37 38-57 6-20 16-30 20-55Z" />
          <path d="M470 110l3 20c3 15 11 20 17 52h-40c6-32 14-37 17-52Z" />
          <path d="M620 182v-32h-20l60-38 40 26 40-42 60 44v42ZM740 96l2-26 2 26Z" />
          <circle cx="275" cy="162" r="20" /><circle cx="300" cy="170" r="14" /><circle cx="560" cy="166" r="18" /><circle cx="120" cy="168" r="16" />
          {CROWD.map((x) => (
            <g key={x}><circle cx={x} cy="168" r="3.2" /><rect x={x - 3} y="171" width="6" height="11" rx="2" /></g>
          ))}
        </g>
      </g>
      <g className="sfx-skyline-lights" transform="translate(160 31.3) scale(0.85)">
        <rect x="160" y="160" width="8" height="12" /><rect x="186" y="160" width="8" height="12" /><rect x="212" y="160" width="8" height="12" />
        <rect x="172" y="114" width="6" height="8" /><rect x="202" y="114" width="6" height="8" />
        <rect x="640" y="160" width="8" height="10" /><rect x="700" y="158" width="8" height="10" /><rect x="760" y="160" width="8" height="10" />
        <circle cx="400" cy="70" r="3" />
      </g>
    </svg>
  </div>
);

interface Props {
  theme: SeasonalTheme;
  intensity: Intensity;
  /** Fill the nearest positioned parent (admin preview) instead of the whole screen. */
  contained?: boolean;
  paused?: boolean;
}

/**
 * Purely decorative particles. Never receives pointer events, moves only with
 * transform/opacity, and uses CSS animations so there are no timers to clean up.
 */
const SeasonalLayer = ({ theme, intensity, contained, paused }: Props) => {
  const pieces = useMemo(() => buildPieces(theme, PARTICLE_COUNTS[theme][intensity]), [theme, intensity]);
  return (
    <div
      aria-hidden="true"
      data-testid={contained ? "seasonal-preview-layer" : "seasonal-layer"}
      data-theme={theme}
      data-intensity={intensity}
      className={cn("sfx-layer", `sfx-theme-${theme}`, contained ? "sfx-contained" : "sfx-global", paused && "sfx-paused")}
    >
      <div className="sfx-tint" />
      {theme === "rain" && intensity !== "low" && <div className="sfx-flash" />}
      {theme === "thadingyut" && <ThadingyutSkyline />}
      {pieces.map((p, i) => (
        <span
          key={i}
          className={cn("sfx-p", `sfx-${p.kind}`)}
          style={{
            left: `${p.left}%`,
            top: p.top === undefined ? undefined : `${p.top}%`,
            ["--sfx-size" as string]: `${p.size.toFixed(1)}px`,
            ["--sfx-dur" as string]: `${p.duration.toFixed(2)}s`,
            ["--sfx-delay" as string]: `${p.delay.toFixed(2)}s`,
            ["--sfx-drift" as string]: `${p.drift.toFixed(0)}px`,
            ["--sfx-o" as string]: p.opacity.toFixed(2),
          }}
        >
          <i />
        </span>
      ))}
    </div>
  );
};

export default memo(SeasonalLayer);

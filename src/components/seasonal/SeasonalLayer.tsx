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
        ...many(count * 0.4, () => piece("lantern", [16, 24], [16, 26], [0.75, 0.95], 22)),
        ...many(count * 0.6, () => piece("gold", [3, 6], [5, 9], [0.5, 0.9], 0, true)),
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

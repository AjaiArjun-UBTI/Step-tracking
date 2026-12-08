"use client";

import { useMemo, type CSSProperties } from "react";
import type { Biome } from "./trail";

function noise(a: number, b: number) {
  const x = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453;
  return x - Math.floor(x);
}

type Effect =
  | { id: number; type: "snowflake"; left: number; size: number; duration: number; delay: number; dx: number }
  | { id: number; type: "butterfly"; top: number; size: number; duration: number; delay: number; color: string }
  | { id: number; type: "firefly"; top: number; duration: number; delay: number; dx: number; dy: number; t: number; t2: number }
  | { id: number; type: "leaf"; left: number; size: number; duration: number; delay: number; dx: number; color: string };

const leaves = (count: number, base: number, id: number, size: number, duration: number, delay: number, drift: number, colors: string[]): Effect[] =>
  Array.from({ length: count }, (_, i) => ({
    id: id + i,
    type: "leaf" as const,
    left: noise(i, 1) * 100,
    size: base + noise(i, 2) * size,
    duration: duration + noise(i, 3) * delay,
    delay: -noise(i, 4) * (delay + 8),
    dx: (noise(i, 5) - 0.5) * drift,
    color: colors[i % 3],
  }));

export function AmbientEffects({ biome }: { biome: Biome }) {
  const effects = useMemo<Effect[]>(() => {
    if (biome === "snow") {
      return Array.from({ length: 36 }, (_, i) => ({
        id: i,
        type: "snowflake" as const,
        left: noise(i, 1) * 100,
        size: 2 + noise(i, 2) * 4,
        duration: 8 + noise(i, 3) * 8,
        delay: -noise(i, 4) * 12,
        dx: (noise(i, 5) - 0.5) * 80,
      }));
    }
    if (biome === "meadow") {
      return [
        { id: 0, type: "butterfly" as const, top: 48, size: 38, duration: 44, delay: -6, color: "#e0699a" },
        { id: 1, type: "butterfly" as const, top: 62, size: 32, duration: 58, delay: -30, color: "#f2c14e" },
        { id: 2, type: "butterfly" as const, top: 36, size: 34, duration: 70, delay: -48, color: "#9b86d6" },
        ...leaves(9, 12, 100, 8, 14, 12, 160, ["#f48fb1", "#ffffff", "#f6c344"]),
      ];
    }
    if (biome === "forest") {
      return [
        ...Array.from({ length: 14 }, (_, i) => ({
          id: i,
          type: "firefly" as const,
          top: 35 + noise(i, 7) * 60,
          duration: 45 + noise(i, 8) * 50,
          delay: -noise(i, 9) * 90,
          dx: (noise(i, 10) - 0.5) * 50,
          dy: (noise(i, 11) - 0.5) * 50,
          t: 3 + noise(i, 10) * 3,
          t2: -noise(i, 11) * 4,
        })),
        ...leaves(10, 14, 100, 8, 16, 12, 180, ["#c9a24a", "#8fbf6a", "#d27a3a"]),
      ];
    }
    return [];
  }, [biome]);

  return <div id="fx" aria-hidden="true">
    {effects.map((effect) => {
      switch (effect.type) {
        case "snowflake":
          return <i key={effect.id} className="fk" style={{
            left: `${effect.left}%`, "--s": `${effect.size}px`, "--t": `${effect.duration}s`,
            "--dl": `${effect.delay}s`, "--dx": `${effect.dx}px`,
          } as CSSProperties} />;
        case "butterfly":
          return <div key={effect.id} className="bf" style={{
            top: `${effect.top}%`, "--t": `${effect.duration}s`, "--dl": `${effect.delay}s`, width: `${effect.size}px`,
          } as CSSProperties}>
            <span className="hop" style={{ animationDelay: `${effect.delay / 9}s` }}>
              <svg viewBox="0 0 24 20" style={{ fill: effect.color }} aria-hidden="true">
                <ellipse cx="7" cy="8" rx="6" ry="7" />
                <ellipse cx="17" cy="8" rx="6" ry="7" />
                <ellipse cx="8" cy="15" rx="4" ry="4.5" />
                <ellipse cx="16" cy="15" rx="4" ry="4.5" />
                <rect x="11.3" y="3" width="1.4" height="14" rx=".7" fill="#3a2a1a" />
              </svg>
            </span>
          </div>;
        case "firefly":
          return <div key={effect.id} className="ffw" style={{
            top: `${effect.top}%`, "--t": `${effect.duration}s`, "--dl": `${effect.delay}s`,
          } as CSSProperties}>
            <i className="ff" style={{
              "--t": `${effect.t}s`, "--dl": `${effect.t2}s`, "--dx": `${effect.dx}px`, "--dy": `${effect.dy}px`,
            } as CSSProperties} />
          </div>;
        case "leaf":
          return <i key={effect.id} className="lf" style={{
            left: `${effect.left}%`, "--s": `${effect.size}px`, "--t": `${effect.duration}s`,
            "--dl": `${effect.delay}s`, "--dx": `${effect.dx}px`, "--c": effect.color,
          } as CSSProperties} />;
      }
    })}
  </div>;
}

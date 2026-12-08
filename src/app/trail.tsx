"use client";

import { useEffect, useRef, type ReactNode } from "react";

export const STEP = 100000;
export const HILLS = 6;
export type Biome = "meadow" | "forest" | "desert" | "beach" | "snow";
export const biomeNames: Record<Biome, string> = { meadow: "Meadow", forest: "Forest", desert: "Desert", beach: "Beach", snow: "Snow" };

const PATH = "M20 190 C140 130 230 215 360 170 S590 120 700 170 S880 200 980 140";
export const hillX = [130, 300, 470, 640, 800, 930];
export const hillHeight = [70, 105, 85, 120, 95, 130];
export const hillFill = ["var(--hA)", "var(--hB)", "var(--hC)", "var(--hA)", "var(--hB)", "var(--hC)"];
export const mateColors = ["#9b86d6", "#e0699a", "#f2c14e"];

const noise = (a: number, b: number) => { const x = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return x - Math.floor(x); };

export function measurer(d: string) {
  const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
  path.setAttribute("d", d);
  return path;
}

export function pointOn(path: SVGPathElement, fraction: number) {
  const point = path.getPointAtLength(path.getTotalLength() * Math.min(Math.max(fraction, 0), 1));
  return { x: point.x, y: point.y };
}

const flower = (x: number, y: number, color: string, scale: number, delay: number) =>
  <g transform={`translate(${x},${y}) scale(${scale})`}><g className="fw" style={{ animationDelay: `${delay}s` }}>
    <path d="M0 0V-16" stroke="var(--g1)" strokeWidth="1.8" />
    <g transform="translate(0,-18)">
      {[0, 72, 144, 216, 288].map((angle) => <circle key={angle} cx={(Math.sin(angle * Math.PI / 180) * 3.6).toFixed(1)} cy={(-Math.cos(angle * Math.PI / 180) * 3.6).toFixed(1)} r="3" fill={color} />)}
      <circle r="2.2" fill="#f2c14e" />
    </g>
  </g></g>;

const tree = (x: number, y: number, scale: number, color: string, snow?: boolean) =>
  <g transform={`translate(${x},${y}) scale(${scale})`}><g className="swy" style={{ animationDelay: `-${(x % 7).toFixed(1)}s` }}>
    <rect x="-3" y="-4" width="6" height="12" fill="#5b4630" />
    <path d="M0-60L-12-38H12ZM0-46L-16-22H16ZM0-30L-20-4H20Z" style={{ fill: color }} />
    {snow && <path d="M0-60L-6-49H6ZM0-46L-8-34H8ZM0-30L-10-17H10Z" fill="#fff" opacity=".9" />}
  </g></g>;

const cactus = (x: number, y: number, scale: number) =>
  <g transform={`translate(${x},${y}) scale(${scale})`}><g className="swy">
    <path d="M0 4V-52M0-14H-14V-30M0-26H14V-40" stroke="#5f9248" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" fill="none" />
  </g></g>;

const barrel = (x: number, y: number, scale: number) =>
  <g transform={`translate(${x},${y}) scale(${scale})`}>
    <ellipse cy="-8" rx="11" ry="12" fill="#6a9a4e" />
    <path d="M0-20V4M-6-18Q-8-8-5 3M6-18Q8-8 5 3" stroke="#3f6a30" strokeWidth="1.2" fill="none" />
    <circle cy="-21" r="2.5" fill="#e0699a" />
  </g>;

const palm = (x: number, y: number, scale: number) =>
  <g transform={`translate(${x},${y}) scale(${scale})`}><g className="swy" style={{ animationDuration: "3s" }}>
    <path d="M0 0Q10-34 2-66" stroke="#8a6a3b" strokeWidth="5" fill="none" strokeLinecap="round" />
    {[[-30, 8], [-22, -10], [0, -18], [24, -10], [32, 8]].map(([dx, dy]) =>
      <path key={dx} d={`M2-66Q${2 + dx / 2} ${-66 + dy - 14} ${2 + dx} ${-66 + dy + 8}`} stroke="var(--g1)" strokeWidth="5" fill="none" strokeLinecap="round" />)}
  </g></g>;

const snowman = (x: number, y: number, scale: number) =>
  <g transform={`translate(${x},${y}) scale(${scale})`}><g className="swy" style={{ animationDuration: "5s" }}>
    <g fill="#fff" stroke="#9fb4d0" strokeWidth="1.3"><circle cy="-12" r="12" /><circle cy="-31" r="9" /><circle cy="-46" r="6.5" /></g>
    <path d="M-9-32L-21-41M9-32L21-41" stroke="#5b4630" strokeWidth="1.6" strokeLinecap="round" />
    <circle cx="-2.4" cy="-47.5" r=".9" fill="#1d2b20" /><circle cx="2.4" cy="-47.5" r=".9" fill="#1d2b20" />
    <circle cy="-30" r="1" fill="#1d2b20" /><circle cy="-25" r="1" fill="#1d2b20" />
    <path d="M0-45.5l7 1.6-7 1z" fill="#f08a2c" />
    <path d="M-7-39.5Q0-36 7-39.5" stroke="#e0699a" strokeWidth="3" fill="none" />
  </g></g>;

export function hillDecor(biome: string, x: number, top: number): ReactNode {
  if (biome === "forest") return <>{tree(x - 34, top + 12, .6, "var(--g1)")}{tree(x + 4, top + 5, .85, "var(--g1)")}{tree(x + 36, top + 12, .55, "var(--g2)")}</>;
  if (biome === "desert") return <>{cactus(x - 24, top + 10, .6)}{barrel(x + 22, top + 10, .7)}</>;
  if (biome === "beach") return palm(x, top + 8, .55);
  if (biome === "snow") return <>{tree(x - 30, top + 12, .6, "var(--g1)", true)}{tree(x + 10, top + 5, .85, "var(--g1)", true)}{snowman(x + 40, top + 12, .5)}</>;
  return <>{flower(x - 36, top + 10, "#e0699a", 1, 0)}{flower(x, top + 3, "#f2c14e", 1.2, .4)}{flower(x + 34, top + 10, "#fff", 1, .8)}{flower(x + 16, top + 6, "#9b86d6", .9, 1.2)}</>;
}

export function Trail({ total, mates, biome }: { total: number; biome: Biome; mates: { id: string; name: string; fraction: number }[] }) {
  const hills = Math.min(Math.floor(total / STEP), HILLS);
  const measure = measurer(PATH);
  const hiker = pointOn(measure, total / (STEP * HILLS));
  const svgRef = useRef<SVGSVGElement>(null);
  const remaining = (hills + 1) * STEP - total;
  const caption = hills >= HILLS
    ? "Meadow complete. A new biome awaits."
    : `${hills} of ${HILLS} hills unlocked · ${remaining.toLocaleString("en-US")} steps to the next`;

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let pointer = 0;
    const apply = () => svgRef.current?.querySelectorAll<SVGGElement>(".px").forEach((layer) => {
      const depth = Number(layer.dataset.r);
      const x = Math.max(-70, Math.min(70, -window.scrollY * depth * 0.5 - pointer * depth * 300));
      layer.style.transform = `translate(${x}px,${Math.min(window.scrollY * depth * 0.25, 24)}px)`;
    });
    const move = (event: PointerEvent) => { pointer = event.clientX / window.innerWidth - 0.5; apply(); };
    window.addEventListener("scroll", apply, { passive: true });
    window.addEventListener("pointermove", move);
    apply();
    return () => { window.removeEventListener("scroll", apply); window.removeEventListener("pointermove", move); };
  }, []);

  return <section className="trail" aria-label="Your trail">
    <div className="tscroll">
      <svg ref={svgRef} viewBox="0 0 1000 230" role="img" aria-label={`Trail with a hill unlocked at every 100,000 steps. ${caption}`}>
        <rect width="1000" height="230" style={{ fill: "var(--g4)" }} />
        <g className="px" data-r="0.02"><circle className="sunp" cx="900" cy="48" r="22" fill="#f2c14e" opacity=".8" /></g>
        <g className="cl"><ellipse cx="210" cy="44" rx="38" ry="10" /><ellipse cx="236" cy="38" rx="24" ry="9" /></g>
        <g className="cl" style={{ animationDuration: "55s", animationDirection: "alternate-reverse" }}><ellipse cx="560" cy="62" rx="44" ry="11" /><ellipse cx="588" cy="55" rx="26" ry="9" /></g>
        {hillX.map((x, index) => {
          const y = 230 - hillHeight[index];
          const top = 57.5 + 0.75 * y;
          return <g key={x} className="px" data-r={index % 2 ? 0.12 : 0.05}><g className={`hill${index >= hills ? " locked" : ""}`}><g className="bob" style={{ animationDelay: `${-index * 1.3}s` }}>
            <path d={`M${x - 120} 230 C${x - 60} ${y} ${x + 60} ${y} ${x + 120} 230Z`} style={{ fill: hillFill[index] }} />
            <g className="fl">{hillDecor(biome, x, top)}</g>
          </g></g></g>;
        })}
        <path d={PATH} fill="none" stroke="#fbfdf8" strokeWidth="16" strokeLinecap="round" opacity=".14" />
        <path d={PATH} fill="none" stroke="#fbfdf8" strokeWidth="8" strokeLinecap="round" strokeDasharray="1 14" opacity=".45" />
        {Array.from({ length: HILLS }, (_, index) => {
          const point = pointOn(measure, (index + 1) / HILLS);
          const done = index < hills;
          const next = index === hills;
          return <g key={index} transform={`translate(${point.x},${point.y})`}>
            <title>{((index + 1) * STEP).toLocaleString("en-US")} steps</title>
            {next && <circle r="9" fill="none" stroke="#f2c14e" strokeWidth="2.5" className="pulse-dot" />}
            <circle r="8" fill={done ? "var(--g1)" : next ? "#f2c14e" : "rgba(255,255,255,.55)"} stroke={done || next ? "#fff" : "var(--g2)"} strokeWidth="2.5" />
            {done && <path d="M-3.5 0L-1 3 4-3" stroke="#fff" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />}
            <text y="23" textAnchor="middle" fontSize="10" fontWeight="700" style={{ fill: "var(--ink)" }} opacity=".75">{(index + 1) * STEP / 1000}k</text>
          </g>;
        })}
        {mates.map((mate, index) => {
          const point = pointOn(measure, mate.fraction);
          return <circle key={mate.id} r="7" fill={mateColors[index % mateColors.length]} stroke="#fbfdf8" strokeWidth="2" transform={`translate(${point.x},${point.y})`}><title>{mate.name}</title></circle>;
        })}
        <g transform={`translate(${hiker.x},${hiker.y})`}><g className="hk">
          <circle r="13" fill="#2d6a3e" stroke="#fbfdf8" strokeWidth="3" />
          <circle cy="-3" r="4" fill="#fbfdf8" />
          <path d="M-6 6 Q0 0 6 6" stroke="#fbfdf8" strokeWidth="2.5" fill="none" strokeLinecap="round" />
        </g></g>
      </svg>
    </div>
    <div className="cap">{caption}</div>
  </section>;
}

const ridgeLayers = ["M0 220 C240 150 480 250 760 190 S1200 140 1440 210 V320H0Z", "M0 250 C300 200 520 280 820 230 S1250 200 1440 250 V320H0Z", "M0 285 C320 255 640 305 980 275 S1300 262 1440 285 V320H0Z"];
const layerPaths: Record<Biome, string[]> = {
  meadow: ridgeLayers,
  forest: ridgeLayers,
  desert: ["M0 232 L110 232 L140 168 L320 168 L350 232 L690 232 L720 188 L850 188 L880 232 L1090 232 L1120 158 L1290 158 L1320 232 L1440 232 V320H0Z", "M0 262 C250 222 600 290 950 242 S1300 250 1440 258 V320H0Z", "M0 292 C400 264 800 306 1100 284 S1350 278 1440 290 V320H0Z"],
  beach: ["M0 238 H1440 V320H0Z", "M0 262 C200 250 300 276 520 262 S900 248 1100 264 S1340 270 1440 258 V320H0Z", "M0 296 C300 276 560 304 860 288 S1250 272 1440 292 V320H0Z"],
  snow: ["M0 230 L180 110 L300 190 L470 70 L640 200 L820 120 L1000 210 L1180 90 L1330 180 L1440 140 V320H0Z", "M0 262 C200 215 420 285 700 240 S1200 215 1440 255 V320H0Z", "M0 292 C320 266 640 306 980 282 S1300 274 1440 290 V320H0Z"],
};

function ridge(d: string) {
  const path = measurer(d.split(" V")[0]);
  const length = path.getTotalLength();
  const points = Array.from({ length: 240 }, (_, i) => path.getPointAtLength(length * i / 239));
  return (x: number) => points.reduce((best, q) => Math.abs(q.x - x) < Math.abs(best.x - x) ? q : best).y;
}

function decor(biome: Biome, layer: number, d: string): ReactNode {
  const R = ridge(d);
  const colors = ["#e0699a", "#f2c14e", "#fff", "#9b86d6"];
  const on = (n: number, x0: number, x1: number, f: (x: number, y: number, k: number) => ReactNode) =>
    Array.from({ length: n }, (_, k) => {
      const x = x0 + (x1 - x0) * (k + .5) / n + (noise(k, layer + 3) - .5) * 30;
      return <g key={k}>{f(x, R(x) + 5, k)}</g>;
    });
  if (biome === "meadow") return layer === 1 ? on(10, 30, 1410, (x, y, k) => flower(x, y, colors[k % 4], .9, k * .3))
    : layer === 2 ? on(20, 20, 1420, (x, y, k) => flower(x, y, colors[(k + 1) % 4], 1.2 + noise(k, 7) * .5, k * .2)) : null;
  if (biome === "forest") return layer === 0 ? on(18, 20, 1420, (x, y) => tree(x, y, .55, "var(--hB)"))
    : layer === 1 ? on(14, 30, 1410, (x, y) => tree(x, y, .9, "var(--g2)")) : on(11, 40, 1400, (x, y) => tree(x, y, 1.4, "var(--g1)"));
  if (biome === "desert") return layer === 1 ? on(5, 100, 1350, (x, y, k) => k % 2 ? barrel(x, y, .9) : cactus(x, y, .8))
    : layer === 2 ? on(7, 60, 1380, (x, y, k) => k % 2 ? barrel(x, y, 1.1) : cactus(x, y, 1.1)) : null;
  if (biome === "beach") return layer === 0 ? <path d="M700 238l0-34 24 34zM690 238h44l-8 8h-28z" fill="#fff" />
    : layer === 1 ? on(9, 40, 1400, (x, y) => <path d={`M${x - 14} ${y + 12}q7-7 14 0t14 0`} stroke="#fff" strokeWidth="2" fill="none" opacity=".8" />)
    : <>{on(3, 150, 1300, (x, y) => palm(x, y, 1.1))}{on(8, 60, 1380, (x, y) => <circle cx={x} cy={y + 10} r="2.5" fill="#f6d0d8" />)}</>;
  return layer === 0 ? [[180, 110], [470, 70], [820, 120], [1180, 90]].map(([x, y]) => <path key={x} d={`M${x} ${y}l-26 38h52z`} fill="#fff" opacity=".9" />)
    : layer === 1 ? on(12, 30, 1410, (x, y) => tree(x, y, .8, "var(--g1)", true))
    : <>{on(8, 60, 1380, (x, y) => tree(x, y, 1.3, "var(--g1)", true))}{on(3, 180, 1260, (x, y) => snowman(x + 30, y, 1.15))}</>;
}

export function Scenery({ biome, hills }: { biome: Biome; hills: number }) {
  const visible = [0, 1, 3].filter((threshold) => hills >= threshold).length;
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const apply = () => root.current?.querySelectorAll<SVGGElement>(".ly").forEach((layer, index) => {
      layer.style.transform = `translateY(${Math.min(window.scrollY * 0.03 * (1 + index), 40)}px)`;
    });
    window.addEventListener("scroll", apply, { passive: true });
    return () => window.removeEventListener("scroll", apply);
  }, []);
  return <div id="scenery" ref={root} aria-hidden="true">
    <svg viewBox="0 0 1440 320" preserveAspectRatio="xMidYMax slice">
      {layerPaths[biome].map((path, index) => <g key={index} className={`ly${index < visible ? " on" : ""}`}>
        <g className="bob" style={{ animationDuration: `${6 + index * 1.5}s`, animationDelay: `${-index * 2}s` }}>
          <path d={path} style={{ fill: `var(--h${"ABC"[index]})` }} />
          {decor(biome, index, path)}
        </g>
      </g>)}
    </svg>
  </div>;
}

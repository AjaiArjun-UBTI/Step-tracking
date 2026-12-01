"use client";

import { useEffect, useRef, type ReactNode } from "react";

export const STEP = 100000;
export const HILLS = 6;
export type Biome = "meadow" | "forest" | "desert" | "alpine";
export const biomeNames: Record<Biome, string> = { meadow: "Meadow", forest: "Forest", desert: "Desert", alpine: "Alpine" };

const PATH = "M20 190 C140 130 230 215 360 170 S590 120 700 170 S880 200 980 140";
const hillX = [130, 300, 470, 640, 800, 930];
const hillHeight = [70, 105, 85, 120, 95, 130];
const hillFill = ["var(--hA)", "var(--hB)", "var(--hC)", "var(--hA)", "var(--hB)", "var(--hC)"];
const mateColors = ["#9b86d6", "#e0699a", "#f2c14e"];

let measure: SVGPathElement | null = null;
function pointAt(fraction: number) {
  measure ??= document.createElementNS("http://www.w3.org/2000/svg", "path");
  measure.setAttribute("d", PATH);
  const point = measure.getPointAtLength(measure.getTotalLength() * Math.min(Math.max(fraction, 0), 1));
  return { x: point.x, y: point.y };
}

export function Trail({ total, mates }: { total: number; mates: { id: string; name: string; fraction: number }[] }) {
  const hills = Math.min(Math.floor(total / STEP), HILLS);
  const fraction = total / (STEP * HILLS);
  const hiker = pointAt(fraction);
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
    return () => { window.removeEventListener("scroll", apply); window.removeEventListener("pointermove", move); };
  }, []);

  return <section className="trail" aria-label="Your trail">
    <div className="tscroll">
      <svg ref={svgRef} viewBox="0 0 1000 230" role="img" aria-label={`Trail with a hill unlocked at every 100,000 steps. ${caption}`}>
        <rect width="1000" height="230" style={{ fill: "var(--g4)" }} />
        <g className="px" data-r="0.02"><circle cx="900" cy="48" r="22" fill="#f2c14e" opacity=".8" /></g>
        {hillX.map((x, index) => {
          const y = 230 - hillHeight[index];
          return <g key={x} className="px" data-r={index % 2 ? 0.12 : 0.05}><g className={`hill${index >= hills ? " locked" : ""}`}>
            <path d={`M${x - 120} 230 C${x - 60} ${y} ${x + 60} ${y} ${x + 120} 230Z`} style={{ fill: hillFill[index] }} />
            <circle className="fl" cx={x - 30} cy={y + 22} r="4.5" fill="#e0699a" />
            <circle className="fl" cx={x + 22} cy={y + 16} r="4" fill="#f2c14e" />
            {index % 2 === 1 && <circle className="fl" cx={x + 50} cy={y + 40} r="4" fill="#9b86d6" />}
          </g></g>;
        })}
        <path d={PATH} fill="none" stroke="#fbfdf8" strokeWidth="9" strokeLinecap="round" strokeDasharray="1 14" opacity=".9" />
        {Array.from({ length: HILLS }, (_, index) => {
          const point = pointAt((index + 1) / HILLS);
          return <g key={index} transform={`translate(${point.x},${point.y - 6})`}><path d="M0 0V-26" stroke="#1d2b20" strokeWidth="2" /><path d="M0-26h14l-4 5 4 5H0z" fill="#e0699a" /></g>;
        })}
        {mates.map((mate, index) => {
          const point = pointAt(mate.fraction);
          return <circle key={mate.id} className="pt" r="7" fill={mateColors[index % mateColors.length]} stroke="#fbfdf8" strokeWidth="2" style={{ transform: `translate(${point.x}px,${point.y}px)` }}><title>{mate.name}</title></circle>;
        })}
        <g className="pt" style={{ transform: `translate(${hiker.x}px,${hiker.y}px)` }}>
          <circle r="13" fill="#2d6a3e" stroke="#fbfdf8" strokeWidth="3" />
          <circle cy="-3" r="4" fill="#fbfdf8" />
          <path d="M-6 6 Q0 0 6 6" stroke="#fbfdf8" strokeWidth="2.5" fill="none" strokeLinecap="round" />
        </g>
      </svg>
    </div>
    <div className="cap">{caption}</div>
  </section>;
}

const layerPaths: Record<Biome, string[]> = {
  meadow: ["M0 220 C240 150 480 250 760 190 S1200 140 1440 210 V320H0Z", "M0 250 C300 200 520 280 820 230 S1250 200 1440 250 V320H0Z", "M0 285 C320 255 640 305 980 275 S1300 262 1440 285 V320H0Z"],
  forest: ["M0 220 C240 150 480 250 760 190 S1200 140 1440 210 V320H0Z", "M0 250 C300 200 520 280 820 230 S1250 200 1440 250 V320H0Z", "M0 285 C320 255 640 305 980 275 S1300 262 1440 285 V320H0Z"],
  desert: ["M0 240 C300 170 500 260 900 200 S1300 220 1440 190 V320H0Z", "M0 265 C250 225 600 290 950 245 S1300 250 1440 262 V320H0Z", "M0 292 C400 265 800 305 1100 285 S1350 280 1440 290 V320H0Z"],
  alpine: ["M0 230 L180 110 L300 190 L470 70 L640 200 L820 120 L1000 210 L1180 90 L1330 180 L1440 140 V320H0Z", "M0 260 L140 190 L330 250 L560 170 L780 255 L1020 180 L1260 250 L1440 205 V320H0Z", "M0 292 C320 268 640 306 980 284 S1300 276 1440 290 V320H0Z"],
};

function decor(biome: Biome): ReactNode {
  if (biome === "forest") return Array.from({ length: 26 }, (_, i) => { const x = i * 57 + ((i * 37) % 30); return <path key={i} d={`M${x} 262l-13 36h26z`} style={{ fill: "var(--g1)" }} />; });
  if (biome === "meadow") return Array.from({ length: 16 }, (_, i) => <circle key={i} cx={40 + i * 91 + ((i * 53) % 40)} cy={262 + ((i * 17) % 14)} r="4" fill={["#e0699a", "#f2c14e", "#9b86d6"][i % 3]} />);
  if (biome === "desert") return [150, 520, 980, 1320].map((x) => <path key={x} d={`M${x} 300v-46M${x} 282h-14v-16M${x} 272h14v-14`} stroke="var(--g2)" strokeWidth="7" strokeLinecap="round" fill="none" />);
  return [[180, 110], [470, 70], [820, 120], [1180, 90]].map(([x, y]) => <path key={x} d={`M${x} ${y}l-26 38h52z`} fill="#fff" opacity=".85" />);
}

export function Scenery({ biome, hills }: { biome: Biome; hills: number }) {
  const visible = [0, 1, 3].filter((threshold) => hills >= threshold).length;
  const decorLayer = biome === "alpine" ? 0 : 1;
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
    <svg viewBox="0 0 1440 320" preserveAspectRatio="none">
      {layerPaths[biome].map((path, index) => <g key={index} className={`ly${index < visible ? " on" : ""}`}>
        <path d={path} style={{ fill: `var(--h${"ABC"[index]})` }} />
        {index === decorLayer && decor(biome)}
      </g>)}
    </svg>
  </div>;
}

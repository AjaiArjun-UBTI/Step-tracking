"use client";

import { Check, LockKeyhole } from "lucide-react";
import type { Member, StepEntry } from "@/lib/challenge";
import { hillDecor, hillFill, hillHeight, hillX, measurer, pointOn, type Biome } from "./trail";

const fmt = (value: number) => Math.round(value).toLocaleString("en-US");
const shortDate = (date: string) => new Date(`${date}T12:00:00`).toLocaleDateString("en-US", { month: "short", day: "numeric" });
const initials = (name: string) => name.split(" ").map((part) => part[0]).join("");
const route = "M30 290 C150 190 250 320 380 250 S560 90 690 190 S860 300 970 140";
const biomeColors: Record<Biome, string[]> = {
  meadow: ["#2d6a3e", "#5a9a55", "#a6cf8e", "#d6eac5"],
  forest: ["#1f5a49", "#3f8a6f", "#8cc4ad", "#c9e4d8"],
  desert: ["#9a4f1e", "#cf8a4b", "#efc48f", "#f7e0bd"],
  beach: ["#0f6f78", "#2fa3a8", "#8fd3d0", "#f1dca8"],
  snow: ["#35557f", "#6f8fbf", "#bfd0e8", "#ffffff"],
};

let measure: SVGPathElement | null = null;
function pointAt(fraction: number) {
  measure ??= measurer(route);
  return pointOn(measure, fraction);
}

export function Journey({ entries, members, userId, biome, start, onBiome }: {
  entries: StepEntry[]; members: Member[]; userId: string; biome: Biome; start: Biome; onBiome: (biome: Biome) => void;
}) {
  const mine = entries.filter((entry) => entry.userId === userId).sort((a, b) => a.date.localeCompare(b.date));
  const total = mine.reduce((sum, entry) => sum + entry.steps, 0);
  const hills = Math.min(Math.floor(total / 100000), 6);
  const unlocked = hills === 6;
  const activeBiome: Biome = biome;
  const reachedDates: string[] = [];
  let accumulated = 0;
  for (const entry of mine) {
    accumulated += entry.steps;
    while (reachedDates.length < 6 && accumulated >= (reachedDates.length + 1) * 100000) reachedDates.push(entry.date);
  }
  const best = mine.reduce<StepEntry | null>((top, entry) => !top || entry.steps > top.steps ? entry : top, null);
  const nextHill = Math.min(hills, 5);
  const toNext = hills === 6 ? 0 : (hills + 1) * 100000 - total;
  const hiker = pointAt(total / 600000);
  const checkpoints = Array.from({ length: 6 }, (_, index) => pointAt((index + 1) / 6));
  const team = members.map((member) => ({
    member,
    total: entries.filter((entry) => entry.userId === member.id).reduce((sum, entry) => sum + entry.steps, 0),
  })).sort((a, b) => b.total - a.total || a.member.name.localeCompare(b.member.name));
  const teamTotal = team.reduce((sum, row) => sum + row.total, 0);

  return <main className="jgrid" aria-label="Journey">
    <section className="trail jmap" aria-label="Journey map">
      <div className="tscroll"><svg viewBox="0 0 1000 360" role="img" aria-label={`Journey map. ${hills} of 6 checkpoints reached.`}>
        <rect width="1000" height="360" fill="var(--g4)" />
        <circle className="sunp" cx="880" cy="56" r="26" fill="#f2c14e" opacity=".8" />
        <g className="cl"><ellipse cx="200" cy="52" rx="44" ry="11" /><ellipse cx="228" cy="45" rx="28" ry="9" /></g>
        <g className="cl" style={{ animationDuration: "55s", animationDirection: "alternate-reverse" }}><ellipse cx="560" cy="80" rx="48" ry="12" /><ellipse cx="590" cy="72" rx="28" ry="9" /></g>
        {hillX.map((x, index) => {
          const y = 360 - hillHeight[index] * 1.35;
          return <g key={x}><g className={`hill${index >= hills ? " locked" : ""}`}><g className="bob" style={{ animationDelay: `${-index * 1.3}s` }}>
            <path d={`M${x - 120} 360 C${x - 60} ${y} ${x + 60} ${y} ${x + 120} 360Z`} style={{ fill: hillFill[index] }} />
            <g className="fl">{hillDecor(activeBiome, x, 90 + 0.75 * y)}</g>
          </g></g></g>;
        })}
        <path d={route} fill="none" stroke="#fbfdf8" strokeWidth="18" strokeLinecap="round" opacity=".14" />
        <path d={route} fill="none" stroke="#fbfdf8" strokeWidth="8" strokeLinecap="round" strokeDasharray="1 14" opacity=".5" />
        {checkpoints.map((point, index) => {
          const reached = index < hills;
          const current = index === hills && !unlocked;
          return <g key={point.x} transform={`translate(${point.x} ${point.y})`}>
            {current && <circle r="17" className="pulse-dot" fill="none" stroke="#f2c14e" strokeWidth="3" />}
            <circle r="12" fill={reached ? "var(--g1)" : current ? "#f2c14e" : "var(--card)"} stroke={reached || current ? "#fff" : "var(--g2)"} strokeWidth="2.5" />
            {reached ? <path d="m-4 0 3 4 6-8" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" /> : <text y="4" textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--ink)">{index + 1}</text>}
            <text y="31" textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--ink)" opacity=".85">{reachedDates[index] ? shortDate(reachedDates[index]) : `${(index + 1) * 100}k`}</text>
          </g>;
        })}
        {team.filter(({ member }) => member.id !== userId).map(({ member, total: steps }, index) => {
          const point = pointAt(steps / 600000);
          return <g key={member.id} transform={`translate(${point.x} ${point.y})`}>
            <circle r="11" fill={["#9b86d6", "#e0699a", "#f2c14e"][index % 3]} stroke="var(--card)" strokeWidth="2" />
            <text y="3.5" textAnchor="middle" fontSize="8" fontWeight="700" fill="#1d2b20">{initials(member.name)}</text>
            <title>{member.name}</title>
          </g>;
        })}
        <g transform={`translate(${hiker.x} ${hiker.y})`}><g className="hk">
          <circle r="15" fill="var(--g1)" stroke="var(--card)" strokeWidth="3" />
          <circle cy="-3" r="4.5" fill="var(--card)" />
          <path d="M-7 7Q0 0 7 7" fill="none" stroke="var(--card)" strokeWidth="2.5" strokeLinecap="round" />
        </g></g>
      </svg></div>
      <div className="cap">Your journey · {activeBiome}</div>
      <div className="jstats">
        <div><b>{(total / 1300).toFixed(0)}</b> km walked</div>
        <div><b>{fmt(total)}</b> steps in total</div>
        <div><b>{mine.length}</b> days logged</div>
        <div><b>{best ? fmt(best.steps) : "-"}</b> best day</div>
        <div>{unlocked ? <b>All hills reached</b> : <><b>{fmt(toNext)}</b> steps to hill {hills + 1}</>}</div>
      </div>
    </section>

    <section className="tile jcp" aria-labelledby="checkpoint-title">
      <h2 id="checkpoint-title">Checkpoints</h2>
      <ol className="list cps">{checkpoints.map((_, index) => {
        const reached = index < hills;
        const current = index === nextHill && !unlocked;
        const progress = Math.min(100, Math.max(0, (total - index * 100000) / 1000));
        return <li key={index} className={`cp${reached ? " done" : current ? " next" : ""}`}>
          <span className="dot">{reached ? <Check size={17} aria-label="Reached" /> : index + 1}</span>
          <span className="t"><b>Hill {index + 1}</b> · {fmt((index + 1) * 100000)} steps<br />
            <small>{reached ? `Reached ${shortDate(reachedDates[index])}` : current ? `${fmt(total - index * 100000)} of 100,000 steps` : "Locked"}</small>
            {current && <span className="pbar2"><i style={{ width: `${progress}%` }} /></span>}
          </span>
        </li>;
      })}</ol>
    </section>

    <section className="tile jbio" aria-labelledby="biome-title">
      <h2 id="biome-title"><span>Biomes</span><span className="lbl small-label">Finish your first biome to unlock the rest</span></h2>
      <div className="pbar2 biome-progress"><i style={{ width: `${Math.min(100, total / 600000 * 100)}%` }} /></div>
      <div className="bgrid">{(Object.keys(biomeColors) as Biome[]).map((id) => {
        const locked = id !== start && !unlocked;
        return <button type="button" className="bcard" key={id} disabled={locked} aria-pressed={activeBiome === id} onClick={() => onBiome(id)}>
          <span className="bcard-title">{id[0].toUpperCase() + id.slice(1)}{locked ? <LockKeyhole size={14} aria-label="Locked" /> : id === start && unlocked ? <Check size={15} aria-label="Complete" /> : null}</span>
          <span className="sws" aria-hidden="true">{biomeColors[id].map((color) => <i key={color} style={{ background: color }} />)}</span>
          <small>{id === start ? unlocked ? "Complete" : `${hills} of 6 hills` : locked ? `Unlocks after the ${start[0].toUpperCase() + start.slice(1)}` : "Unlocked"}</small>
        </button>;
      })}</div>
    </section>

    <section className="tile jteam" aria-labelledby="team-title">
      <h2 id="team-title"><span>Team on the trail</span><span className="pill">{fmt(teamTotal)} steps together</span></h2>
      <ul className="list">{team.map(({ member, total: steps }) => <li key={member.id} className={member.id === userId ? "you" : ""}>
        <span className="av">{initials(member.name)}</span><span className="who">{member.name}<span className="mb"><i style={{ width: `${Math.min(100, steps / 600000 * 100)}%` }} /></span></span>
        <span className="n">{fmt(steps)} <small className="lbl">· {Math.min(6, Math.floor(steps / 100000))} hills</small></span>
      </li>)}</ul>
    </section>
  </main>;
}

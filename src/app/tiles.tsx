"use client";

import { useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { dailyActivity, shiftDate, type StepEntry } from "@/lib/challenge";

type Row = { id: string; name: string; total: number; days: number; rank: number };

const fmt = (value: number) => Math.round(value).toLocaleString("en-US");
const parse = (date: string) => new Date(`${date}T12:00:00`);
const initials = (name: string) => name.split(" ").map((part) => part[0]).join("");
const longDate = (date: string) => parse(date).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
const shortDate = (date: string) => parse(date).toLocaleDateString("en-US", { month: "short", day: "numeric" });
const level = (steps: number, goal: number) => { const ratio = steps / goal; return ratio < 1 ? 0 : ratio < 1.2 ? 1 : ratio < 1.5 ? 2 : ratio < 1.8 ? 3 : 4; };

function Ring({ size, pct, stroke }: { size: number; pct: number; stroke: number }) {
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  return <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ transform: "rotate(-90deg)" }} aria-hidden="true">
    <circle className="tr" cx={size / 2} cy={size / 2} r={radius} fill="none" strokeWidth={stroke} />
    <circle className="pr" cx={size / 2} cy={size / 2} r={radius} fill="none" strokeWidth={stroke} strokeDasharray={circumference} strokeDashoffset={circumference * (1 - Math.min(pct, 1))} />
  </svg>;
}

export function SummaryTiles({ total, logged, goalDays, goal }: {
  total: number; logged: number; goalDays: number; goal: number;
}) {
  return <section className="sum" aria-label="Summary">
    <div className="tile"><small>Steps this week</small><span className="big">{fmt(total)}</span><small>{logged} of 7 days logged</small></div>
    <div className="tile"><small>Daily average</small><span className="big">{fmt(logged ? total / logged : 0)}</span><small>steps per logged day</small></div>
    <div className="tile"><small>Distance</small><span className="big">{(total / 1300).toFixed(1)}<span className="unit">km</span></span><small>about 1,300 steps per km</small></div>
    <div className="tile"><small>Goal days</small><span className="big">{goalDays}<span className="unit">/ 7</span></span><small>{fmt(goal)} steps per day</small></div>
  </section>;
}

function StepForm({ date, steps, onSave }: { date: string; steps?: number; onSave: (date: string, steps: number) => Promise<string | null> }) {
  const [mode, setMode] = useState<"add" | "set">("add");
  const [amount, setAmount] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const adding = mode === "add" || steps === undefined;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = adding ? Number(amount) : Number(new FormData(event.currentTarget).get("total"));
    if (!Number.isSafeInteger(value) || value < (adding ? 1 : 0)) { setError(adding ? "Enter a whole number of steps above 0." : "Enter a whole number of steps, 0 or more."); setNotice(""); return; }
    setBusy(true);
    const failure = await onSave(date, adding ? (steps ?? 0) + value : value);
    setBusy(false);
    setError(failure ?? "");
    setNotice(failure ? "" : steps === undefined ? "Steps added." : adding ? "Steps added." : "Total updated.");
    if (!failure) setAmount("");
  }
  function chip(value: number) { setError(""); setAmount(String((Number(amount) || 0) + value)); }

  return <form onSubmit={submit} className="add-form">
    {steps !== undefined && <div className="seg mode-seg" role="group" aria-label="Entry mode">
      <button type="button" aria-pressed={adding} onClick={() => { setMode("add"); setError(""); }}>Add steps</button>
      <button type="button" aria-pressed={!adding} onClick={() => { setMode("set"); setError(""); }}>Edit total</button>
    </div>}
    <label className="lbl" htmlFor="amount">{adding ? "Steps to add" : "Total steps for this day"}</label>
    {adding
      ? <input id="amount" type="number" min="1" max="100000" step="1" inputMode="numeric" placeholder="0" value={amount} onChange={(event) => setAmount(event.target.value)} />
      : <input key={steps} id="amount" name="total" type="number" min="0" max="100000" step="1" inputMode="numeric" defaultValue={steps} required />}
    {adding && <div className="chips">{[1000, 2500, 5000].map((value) => <button type="button" className="chip" key={value} onClick={() => chip(value)}>+{fmt(value)}</button>)}</div>}
    <button className="btn" type="submit" disabled={busy}>{adding ? "Add steps" : "Save total"}</button>
    {error && <p role="alert" className="err">{error}</p>}
    {notice && <p role="status" className="ok">{notice}</p>}
  </form>;
}

export function DayCard({ date, today, steps, goal, onSave, onGoal, onToday }: {
  date: string; today: string; steps?: number; goal: number;
  onSave: (date: string, steps: number) => Promise<string | null>; onGoal: (goal: number) => Promise<string | null>; onToday: () => void;
}) {
  const [goalError, setGoalError] = useState("");
  const current = steps ?? 0;

  async function saveGoal(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next = Number(new FormData(event.currentTarget).get("goal"));
    setGoalError((await onGoal(next)) ?? "");
  }

  return <section className="tile today" id="day-card" aria-labelledby="today-title">
    <h2 id="today-title"><span>{date === today ? "Today" : longDate(date)}</span>{date !== today && <button type="button" className="eb" onClick={onToday}>Back to today</button>}</h2>
    <div className="row">
      <div className="ringwrap"><Ring size={120} pct={current / goal} stroke={12} /><div className="c"><div>{Math.min(100, Math.round(current / goal * 100))}%<small>of goal</small></div></div></div>
      <div><div className="big">{fmt(current)}</div><div className="lbl">{current >= goal ? "Goal reached. Everything now is a bonus." : `${fmt(goal - current)} steps to your goal`}</div></div>
    </div>
    <StepForm key={date} date={date} steps={steps} onSave={onSave} />
    <details className="goalset">
      <summary>Daily goal: {fmt(goal)}</summary>
      <form onSubmit={saveGoal}>
        <label className="sr-only" htmlFor="goal">Daily step goal</label>
        <input key={goal} id="goal" name="goal" type="number" min="1" max="100000" step="1" defaultValue={goal} required />
        <button className="btn sm" type="submit">Save</button>
      </form>
      {goalError && <p role="alert" className="err">{goalError}</p>}
    </details>
  </section>;
}

export function CalendarTile({ byDate, today, goal, month, selected, onMonth, onSelect }: {
  byDate: Map<string, StepEntry>; today: string; goal: number; month: string; selected: string;
  onMonth: (month: string) => void; onSelect: (date: string) => void;
}) {
  const grid = useRef<HTMLDivElement>(null);
  const [year, monthIndex] = month.split("-").map(Number);
  const first = new Date(year, monthIndex - 1, 1);
  const count = new Date(year, monthIndex, 0).getDate();
  const offset = (first.getDay() + 6) % 7;
  const shiftMonth = (delta: number) => {
    const next = new Date(year, monthIndex - 1 + delta, 1);
    onMonth(`${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, "0")}`);
  };

  function keyDown(event: KeyboardEvent) {
    const move = ({ ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 } as Record<string, number>)[event.key];
    if (!move) return;
    const days = [...(grid.current?.querySelectorAll<HTMLButtonElement>(".d") ?? [])];
    const target = days[days.indexOf(document.activeElement as HTMLButtonElement) + move];
    if (target && !target.disabled) { event.preventDefault(); target.focus(); }
  }

  return <section className="tile cal" id="calendar" aria-labelledby="calendar-title">
    <h2 id="calendar-title"><span>Calendar</span>
      <span className="nav">
        <button type="button" onClick={() => shiftMonth(-1)} aria-label="Previous month">‹</button>
        <span className="month-name">{first.toLocaleDateString("en-US", { month: "long", year: "numeric" })}</span>
        <button type="button" onClick={() => shiftMonth(1)} aria-label="Next month" disabled={month >= today.slice(0, 7)}>›</button>
      </span>
    </h2>
    <div className="dow" aria-hidden="true">{["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => <span key={day}>{day}</span>)}</div>
    <div className="days" ref={grid} role="group" aria-label="Days" onKeyDown={keyDown}>
      {Array.from({ length: offset }, (_, index) => <span key={`blank-${index}`} />)}
      {Array.from({ length: count }, (_, index) => {
        const date = `${month}-${String(index + 1).padStart(2, "0")}`;
        const steps = byDate.get(date)?.steps;
        const future = date > today;
        const label = `${longDate(date)}${steps !== undefined ? `, ${fmt(steps)} steps` : future ? "" : ", not logged"}${date === today ? ", today" : ""}`;
        return <button type="button" key={date} className={`d ${steps === undefined ? "none" : `l${level(steps, goal)}`}${date === today ? " is-today" : ""}${date === selected ? " sel" : ""}`} disabled={future} aria-pressed={date === selected} aria-label={label} onClick={() => onSelect(date)}>{index + 1}</button>;
      })}
    </div>
    <div className="legend"><span>Less</span><i className="l1" /><i className="l2" /><i className="l3" /><i className="l4" /><span>More</span><i className="l0 gap-left" /><span>Below goal</span></div>
    <p className="lbl pad-top">Select a day to log or edit its steps in the card.</p>
  </section>;
}

export function WeekTile({ start, entries, userId, goal, today, onShift }: {
  start: string; entries: StepEntry[]; userId: string; goal: number; today: string; onShift: (delta: number) => void;
}) {
  const days = dailyActivity(entries, userId, start, 7);
  const max = Math.max(goal * 1.6, ...days.map((day) => day.steps * 1.1));
  const label = (date: string) => parse(date).toLocaleDateString("en-US", { weekday: "short" });
  return <section className="tile week" aria-labelledby="week-title">
    <h2 id="week-title"><span>This week</span><span className="nav">
      <button type="button" onClick={() => onShift(-7)} aria-label="Previous week">‹</button>
      <span className="month-name small-name">{shortDate(start)} – {shortDate(shiftDate(start, 6))}</span>
      <button type="button" onClick={() => onShift(7)} aria-label="Next week">›</button>
    </span></h2>
    <div className="bars" role="img" aria-label={`Steps per day: ${days.map((day) => `${label(day.date)} ${day.steps}`).join(", ")}. Goal ${goal}.`}>
      {days.map((day, index) => <div key={day.date} className={`bar${day.date > today ? " future" : day.steps >= goal ? "" : " low"}`} style={{ height: `${day.date > today || !day.logged ? 4 : Math.max(4, day.steps / max * 100)}%`, animationDelay: `${index * 70}ms` }} title={day.logged ? `${fmt(day.steps)} steps` : undefined} />)}
      <div className="goal" style={{ bottom: `${goal / max * 100}%` }} />
    </div>
    <div className="bl" aria-hidden="true">{days.map((day) => <span key={day.date}>{label(day.date)}</span>)}</div>
  </section>;
}

export function BoardTile({ rows, userId }: { rows: Row[]; userId: string }) {
  const maximum = Math.max(1, ...rows.map((row) => row.total));
  const current = rows.find((row) => row.id === userId);
  return <section className="tile board" aria-labelledby="board-title">
    <h2 id="board-title"><span>Weekly leaderboard</span>{current?.total ? <span className="pill">You&apos;re #{current.rank}</span> : null}</h2>
    <ul className="list">{rows.map((row) => <li key={row.id} className={row.id === userId ? "you" : ""}>
      <span className="rank">{row.total ? row.rank : "-"}</span><span className="av">{initials(row.name)}</span>
      <span className="who">{row.name}<span className="mb"><i style={{ width: `${row.total / maximum * 100}%` }} /></span></span><span className="n">{fmt(row.total)}</span>
    </li>)}</ul>
    {rows.every((row) => row.total === 0) && <p className="lbl pad-top">No steps logged for this week yet.</p>}
  </section>;
}

export function EntriesTile({ entries, goal, onEdit }: { entries: StepEntry[]; goal: number; onEdit: (date: string) => void }) {
  const recent = [...entries].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5);
  return <section className="tile ent" aria-labelledby="entries-title">
    <h2 id="entries-title">My entries</h2>
    <ul className="list">{recent.length ? recent.map((entry) => <li key={entry.id}>
      <span>{shortDate(entry.date)}</span><span className={`pill${entry.steps >= goal ? "" : " low"}`}>{entry.steps >= goal ? "Reached" : "Almost there"}</span>
      <span className="n">{fmt(entry.steps)}</span><button type="button" className="eb" onClick={() => onEdit(entry.date)} aria-label={`Edit steps for ${shortDate(entry.date)}`}>Edit</button>
    </li>) : <li className="lbl">No steps logged yet. Add today&apos;s first steps.</li>}</ul>
  </section>;
}

export function HistoryTile({ entries, goal, today, onEdit }: { entries: StepEntry[]; goal: number; today: string; onEdit: (date: string) => void }) {
  const [range, setRange] = useState("30");
  const [status, setStatus] = useState("all");
  const byDate = new Map(entries.map((entry) => [entry.date, entry]));
  const days = Number(range);
  const window = Array.from({ length: days }, (_, index) => shiftDate(today, -index))
    .filter((date) => byDate.has(date)).map((date) => byDate.get(date)!);
  const rows = window.filter((entry) => status === "all" || (status === "reached") === (entry.steps >= goal));
  return <details className="tile hist">
    <summary><span>History <span className="pill">{entries.length} days logged</span></span></summary>
    <div className="filters">
      <select aria-label="History range" value={range} onChange={(event) => setRange(event.target.value)}>
        <option value="7">7 days</option><option value="30">30 days</option><option value="90">90 days</option>
      </select>
      <select aria-label="History status" value={status} onChange={(event) => setStatus(event.target.value)}>
        <option value="all">All</option><option value="reached">Reached</option><option value="almost">Almost there</option>
      </select>
    </div>
    <div className="tw"><table><thead><tr><th>Date</th><th>Status</th><th className="r">Steps</th><th className="r">Of goal</th><th><span className="sr-only">Actions</span></th></tr></thead>
      <tbody>{rows.length ? rows.map((entry) => <tr key={entry.id}>
        <td>{shortDate(entry.date)}</td><td><span className={`pill${entry.steps >= goal ? "" : " low"}`}>{entry.steps >= goal ? "Reached" : "Almost there"}</span></td>
        <td className="r"><b>{fmt(entry.steps)}</b></td><td className="r">{Math.round(entry.steps / goal * 100)}%</td>
        <td className="r"><button type="button" className="eb" onClick={() => onEdit(entry.date)} aria-label={`Edit steps for ${shortDate(entry.date)}`}>Edit</button></td>
      </tr>) : <tr><td colSpan={5} className="lbl">No entries match these filters.</td></tr>}</tbody>
    </table></div>
  </details>;
}

export function DashboardView({ entries, userId, goal, today, onEdit }: {
  entries: StepEntry[]; userId: string; goal: number; today: string; onEdit: (date: string) => void;
}) {
  const [range, setRange] = useState("30");
  const [status, setStatus] = useState("all");
  const byDate = new Map(entries.map((entry) => [entry.date, entry]));
  const recent = (days: number) => Array.from({ length: days }, (_, index) => shiftDate(today, -index)).filter((date) => byDate.has(date)).map((date) => byDate.get(date)!);
  const best = entries.reduce<StepEntry | null>((top, entry) => !top || entry.steps > top.steps ? entry : top, null);
  let streak = 0;
  for (let index = (byDate.get(today)?.steps ?? 0) >= goal ? 0 : 1; index < 400; index++) {
    if ((byDate.get(shiftDate(today, -index))?.steps ?? 0) >= goal) streak++; else break;
  }
  const days = Number(range);
  const window = recent(days);
  const rate = window.length ? Math.round(window.filter((entry) => entry.steps >= goal).length / window.length * 100) : 0;
  const rows = window.filter((entry) => status === "all" || (status === "reached") === (entry.steps >= goal));
  const series = Array.from({ length: 30 }, (_, index) => byDate.get(shiftDate(today, index - 29))?.steps ?? 0);
  const top = Math.max(16000, ...series);
  const y = (value: number) => 150 - value / top * 140;
  const trend = series.map((_, index) => { const part = series.slice(Math.max(0, index - 6), index + 1); return `${index * 20 + 10},${y(part.reduce((sum, value) => sum + value, 0) / part.length)}`; });
  const kpis: [string, string, string][] = [
    ["Best day", best ? fmt(best.steps) : "-", best ? shortDate(best.date) : "No entries yet"],
    ["Current streak", String(streak), "days at goal"],
    ["Distance", fmt(entries.reduce((sum, entry) => sum + entry.steps, 0) / 1300), "km walked, approx."],
    ["Goal rate", `${rate}%`, `last ${days} days`],
  ];

  return <section className="dgrid" aria-label="Dashboard" data-user={userId}>
    {kpis.map(([title, value, caption]) => <div className="tile kp" key={title}><small>{title}</small><div className="big">{value}</div><small>{caption}</small></div>)}
    <section className="tile trend"><h2>Last 30 days <span className="lbl small-label">Line: 7-day average</span></h2>
      <svg viewBox="0 0 600 160" role="img" aria-label="Steps per day for the last 30 days">
        {series.map((value, index) => <rect key={index} x={index * 20 + 3} y={y(value)} width="14" height={150 - y(value)} rx="3" style={{ fill: `var(--${value >= goal ? "g1" : "g3"})` }} />)}
        <line x1="0" x2="600" y1={y(goal)} y2={y(goal)} stroke="var(--g2)" strokeDasharray="4 4" />
        <polyline points={trend.join(" ")} fill="none" stroke="var(--pink)" strokeWidth="2.5" />
      </svg>
    </section>
    <section className="tile tbl"><h2>All entries <span className="filters">
      <select aria-label="Range" value={range} onChange={(event) => setRange(event.target.value)}><option value="7">7 days</option><option value="30">30 days</option><option value="90">90 days</option></select>
      <select aria-label="Status" value={status} onChange={(event) => setStatus(event.target.value)}><option value="all">All</option><option value="reached">Reached</option><option value="almost">Almost there</option></select>
    </span></h2>
      <div className="tw"><table><thead><tr><th>Date</th><th>Status</th><th className="r">Steps</th><th className="r">Of goal</th><th><span className="sr-only">Actions</span></th></tr></thead>
        <tbody>{rows.length ? rows.map((entry) => <tr key={entry.id}>
          <td>{shortDate(entry.date)}</td><td><span className={`pill${entry.steps >= goal ? "" : " low"}`}>{entry.steps >= goal ? "Reached" : "Almost there"}</span></td>
          <td className="r"><b>{fmt(entry.steps)}</b></td><td className="r">{Math.round(entry.steps / goal * 100)}%</td>
          <td className="r"><button type="button" className="eb" onClick={() => onEdit(entry.date)} aria-label={`Edit steps for ${shortDate(entry.date)}`}>Edit</button></td>
        </tr>) : <tr><td colSpan={5} className="lbl">No entries match these filters.</td></tr>}</tbody>
      </table></div>
    </section>
  </section>;
}

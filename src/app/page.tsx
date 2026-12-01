"use client";

import { useEffect, useState, useSyncExternalStore, type FormEvent } from "react";
import {
  dailyActivity, dateKey, leaderboard, members, readEntries, saveEntry, shiftDate, weekStart,
  type Member, type StepEntry,
} from "@/lib/challenge";
import { Scenery, Trail, HILLS, STEP, biomeNames, type Biome } from "./trail";
import { BoardTile, CalendarTile, DashboardView, EntriesTile, SummaryTiles, TodayTile, WeekTile } from "./tiles";

const entriesKey = "step-tracking.entries.v1";
const sessionKey = "step-tracking.member.v1";
const changeEvent = "step-tracking-change";

function subscribe(notify: () => void) {
  window.addEventListener("storage", notify);
  window.addEventListener(changeEvent, notify);
  return () => {
    window.removeEventListener("storage", notify);
    window.removeEventListener(changeEvent, notify);
  };
}

function entriesSnapshot() {
  try { return localStorage.getItem(entriesKey) ?? "[]"; }
  catch { return "unavailable"; }
}

function sessionSnapshot() {
  try { return sessionStorage.getItem(sessionKey) ?? ""; }
  catch { return ""; }
}

function serverSnapshot() { return null; }

const initials = (name: string) => name.split(" ").map((part) => part[0]).join("");

function Dashboard({ member, entries, onSignOut }: { member: Member; entries: StepEntry[]; onSignOut: () => void }) {
  const today = dateKey(new Date());
  const [view, setView] = useState<"bento" | "dash">("bento");
  const [chosenBiome, setBiome] = useState<Biome>("meadow");
  const [week, setWeek] = useState(weekStart(today));
  const [month, setMonth] = useState(today.slice(0, 7));
  const [selected, setSelected] = useState(today);
  const goalKey = `step-tracking.goal.${member.id}.v1`;
  const rawGoal = useSyncExternalStore(subscribe, () => {
    try { return localStorage.getItem(goalKey) ?? "8000"; }
    catch { return "8000"; }
  }, () => "8000");
  const goal = Number.isSafeInteger(Number(rawGoal)) && Number(rawGoal) > 0 && Number(rawGoal) <= 100000 ? Number(rawGoal) : 8000;

  const mine = entries.filter((entry) => entry.userId === member.id);
  const byDate = new Map(mine.map((entry) => [entry.date, entry]));
  const total = mine.reduce((sum, entry) => sum + entry.steps, 0);
  const hills = Math.min(Math.floor(total / STEP), HILLS);
  const biome: Biome = hills >= HILLS ? chosenBiome : "meadow";
  const ranking = leaderboard(entries, week);
  const myRow = ranking.find((row) => row.id === member.id)!;
  const weekDays = dailyActivity(entries, member.id, week, 7);
  const goalDays = weekDays.filter((day) => day.logged && day.steps >= goal).length;
  const mates = members.filter((other) => other.id !== member.id).map((other) => ({
    id: other.id,
    name: other.name,
    fraction: entries.filter((entry) => entry.userId === other.id).reduce((sum, entry) => sum + entry.steps, 0) / (STEP * HILLS),
  }));

  useEffect(() => {
    document.documentElement.dataset.biome = biome;
    return () => { delete document.documentElement.dataset.biome; };
  }, [biome]);

  useEffect(() => {
    const move = (event: PointerEvent) => {
      document.documentElement.style.setProperty("--mx", `${event.clientX}px`);
      document.documentElement.style.setProperty("--my", `${event.clientY}px`);
    };
    window.addEventListener("pointermove", move);
    return () => window.removeEventListener("pointermove", move);
  }, []);

  function commit(input: { id?: string; date: string; steps: number }): string | null {
    try {
      const next = saveEntry(readEntries(entriesSnapshot()), sessionSnapshot(), input);
      localStorage.setItem(entriesKey, JSON.stringify(next));
      window.dispatchEvent(new Event(changeEvent));
      return null;
    } catch (failure) {
      return failure instanceof Error ? failure.message : "Unable to save steps. Please try again.";
    }
  }

  function addToday(amount: number) {
    const existing = byDate.get(today);
    const failure = commit({ id: existing?.id, date: today, steps: (existing?.steps ?? 0) + amount });
    if (!failure) { setSelected(today); setMonth(today.slice(0, 7)); setWeek(weekStart(today)); }
    return failure;
  }

  function updateGoal(next: number) {
    if (!Number.isSafeInteger(next) || next < 1 || next > 100000) return "Enter a whole number between 1 and 100,000.";
    try {
      localStorage.setItem(goalKey, String(next));
      window.dispatchEvent(new Event(changeEvent));
      return null;
    } catch { return "Unable to save your goal. Check browser storage permissions."; }
  }

  function editDate(date: string) {
    setSelected(date);
    setMonth(date.slice(0, 7));
    setWeek(weekStart(date));
    setView("bento");
    requestAnimationFrame(() => document.getElementById("calendar")?.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start",
    }));
  }

  return <>
    <Scenery biome={biome} hills={hills} />
    <div className="wrap">
      <header>
        <div className="brand"><div className="logo" aria-hidden="true"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d6a3e" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M2 12h4l3-8 5 16 3-8h5" /></svg></div>Step Tracking</div>
        <div className="ctl">
          <div className="seg" role="group" aria-label="View">
            <button type="button" aria-pressed={view === "bento"} onClick={() => setView("bento")}>Bento</button>
            <button type="button" aria-pressed={view === "dash"} onClick={() => setView("dash")}>Dashboard</button>
          </div>
          <div className="seg" role="group" aria-label="Biome">
            {(Object.keys(biomeNames) as Biome[]).map((id) => {
              const locked = id !== "meadow" && hills < HILLS;
              return <button type="button" key={id} aria-pressed={biome === id} disabled={locked} onClick={() => setBiome(id)}
                title={locked ? `Unlocks when you complete the Meadow (${hills} of ${HILLS} hills)` : undefined}>
                {biomeNames[id]}{locked ? " \u{1F512}" : id === "meadow" ? (hills >= HILLS ? " \u2713" : ` ${hills}/${HILLS}`) : ""}
              </button>;
            })}
          </div>
          <div className="me"><span className="badge">Local demo</span><span className="av">{initials(member.name)}</span>{member.name}
            <button type="button" className="eb" onClick={onSignOut}>Sign out</button></div>
        </div>
      </header>
      <div className="hello"><h1>Hey, {member.name.split(" ")[0]}. Keep moving.</h1>
        <span className="datepill">{new Date(`${today}T12:00:00`).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}</span></div>
      <Trail total={total} mates={mates} />
      <SummaryTiles total={myRow.total} logged={myRow.days} goalDays={goalDays} rank={myRow.total ? myRow.rank : null} goal={goal} teamSize={members.length} />
      {view === "bento" ? <main className="bento">
        <TodayTile steps={byDate.get(today)?.steps ?? 0} goal={goal} onAdd={addToday} onGoal={updateGoal} />
        <CalendarTile byDate={byDate} today={today} goal={goal} month={month} selected={selected} onMonth={setMonth} onSelect={setSelected} onSave={commit} />
        <WeekTile start={week} entries={entries} userId={member.id} goal={goal} today={today} onShift={(delta) => setWeek(shiftDate(week, delta))} />
        <BoardTile rows={ranking} userId={member.id} />
        <EntriesTile entries={mine} goal={goal} onEdit={editDate} />
      </main> : <DashboardView entries={mine} userId={member.id} goal={goal} today={today} onEdit={editDate} />}
    </div>
  </>;
}

export default function Home() {
  const raw = useSyncExternalStore(subscribe, entriesSnapshot, serverSnapshot);
  const session = useSyncExternalStore(subscribe, sessionSnapshot, serverSnapshot);
  const [error, setError] = useState("");
  if (raw === null || session === null) return <main className="login"><h1>Step Tracking</h1><p role="status">Loading...</p></main>;
  let entries: StepEntry[];
  try { entries = readEntries(raw); }
  catch {
    return <main className="login"><h1>Step Tracking</h1><p role="alert" className="err">Saved entries could not be loaded. Enable browser storage or restore valid data for this site, then reload. Your existing data has not been overwritten.</p></main>;
  }
  const member = members.find((candidate) => candidate.id === session);
  function signOut() {
    try {
      sessionStorage.removeItem(sessionKey);
      window.dispatchEvent(new Event(changeEvent));
      setError("");
    } catch { setError("Unable to sign out. Check browser storage permissions."); }
  }
  if (member) return <><Dashboard key={member.id} member={member} entries={entries} onSignOut={signOut} />{error && <p className="err" role="alert">{error}</p>}</>;
  function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const userId = String(new FormData(event.currentTarget).get("member"));
    if (!members.some((candidate) => candidate.id === userId)) return;
    try {
      sessionStorage.setItem(sessionKey, userId);
      window.dispatchEvent(new Event(changeEvent));
      setError("");
    } catch { setError("Enable browser storage to sign in."); }
  }
  return <main className="login">
    <div className="login-heading"><div className="logo" aria-hidden="true"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d6a3e" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M2 12h4l3-8 5 16 3-8h5" /></svg></div><h1>Step Tracking</h1><span className="badge">Local demo</span></div>
    <form onSubmit={signIn} className="tile login-form">
      <h2>Welcome back.</h2>
      <label className="lbl" htmlFor="member">Demo account</label>
      <select id="member" name="member" defaultValue="" required>
        <option value="" disabled>Select your account</option>
        {members.map((candidate) => <option key={candidate.id} value={candidate.id}>{candidate.name} ({candidate.email})</option>)}
      </select>
      <button className="btn" type="submit">Sign in</button>
      {error && <p role="alert" className="err">{error}</p>}
    </form>
  </main>;
}

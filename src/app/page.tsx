"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import type { User } from "@supabase/supabase-js";
import {
  dailyActivity, dateKey, leaderboard, shiftDate, validateEntry, weekStart,
  type Member, type StepEntry,
} from "@/lib/challenge";
import { supabase } from "@/lib/supabase/client";
import { getGoal, listEntries, listMembers, setBiome, setGoal, upsertEntry } from "@/lib/supabase/data";
import { Scenery, Trail, HILLS, STEP, biomeNames, type Biome } from "./trail";
import { AmbientEffects } from "./ambient";
import { Journey } from "./journey";
import { BoardTile, CalendarTile, DayCard, HistoryTile, SummaryTiles, WeekTile } from "./tiles";

type Loaded = { userId: string; members: Member[]; entries: StepEntry[]; goal: number };

const initials = (name: string) => name.split(" ").map((part) => part[0]).join("");

function Dashboard({ member, members, entries, goal, onSave, onGoal, onBiome, onSignOut }: {
  member: Member; members: Member[]; entries: StepEntry[]; goal: number;
  onSave: (date: string, steps: number) => Promise<string | null>;
  onGoal: (goal: number) => Promise<string | null>;
  onBiome: (biome: Biome) => Promise<string | null>;
  onSignOut: () => void;
}) {
  const today = dateKey(new Date());
  const [view, setView] = useState<"bento" | "journey">("bento");
  const [chosenBiome, setChosenBiome] = useState<Biome>(member.biome);
  const [biomeError, setBiomeError] = useState("");
  const [week, setWeek] = useState(weekStart(today));
  const [month, setMonth] = useState(today.slice(0, 7));
  const [selected, setSelected] = useState(today);

  const mine = entries.filter((entry) => entry.userId === member.id);
  const byDate = new Map(mine.map((entry) => [entry.date, entry]));
  const total = mine.reduce((sum, entry) => sum + entry.steps, 0);
  const hills = Math.min(Math.floor(total / STEP), HILLS);
  const start: Biome = member.biome;
  const biome: Biome = hills >= HILLS ? chosenBiome : start;

  async function pickBiome(next: Biome) {
    if (next === biome) return;
    const previous = chosenBiome;
    setChosenBiome(next);
    const failure = await onBiome(next);
    setBiomeError(failure ?? "");
    if (failure) setChosenBiome(previous);
  }
  const ranking = leaderboard(entries, week, members);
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

  async function saveDay(date: string, steps: number) {
    const failure = await onSave(date, steps);
    if (!failure) { setMonth(date.slice(0, 7)); setWeek(weekStart(date)); }
    return failure;
  }

  function updateGoal(next: number) {
    if (!Number.isSafeInteger(next) || next < 1 || next > 100000) return Promise.resolve("Enter a whole number between 1 and 100,000.");
    return onGoal(next);
  }

  function editDate(date: string) {
    setSelected(date);
    setMonth(date.slice(0, 7));
    setWeek(weekStart(date));
    setView("bento");
    requestAnimationFrame(() => document.getElementById("day-card")?.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start",
    }));
  }

  return <>
    <Scenery biome={biome} hills={hills} />
    <AmbientEffects biome={biome} />
    <div className="wrap">
      <header>
        <div className="brand"><div className="logo" aria-hidden="true"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d6a3e" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M2 12h4l3-8 5 16 3-8h5" /></svg></div>Step Tracking</div>
        <div className="ctl">
          <div className="seg" role="group" aria-label="Biome">
            {(Object.keys(biomeNames) as Biome[]).map((id) => {
              const locked = id !== start && hills < HILLS;
              return <button type="button" key={id} aria-pressed={biome === id} disabled={locked} onClick={() => pickBiome(id)}
                title={locked ? `Unlocks when you complete the ${biomeNames[start]} (${hills} of ${HILLS} hills)` : undefined}>
                {biomeNames[id]}{locked ? " \u{1F512}" : hills >= HILLS ? (biome === id ? " \u2713" : "") : ` ${hills}/${HILLS}`}
              </button>;
            })}
          </div>
          <div className="me"><span className="av">{initials(member.name)}</span>{member.name}
            <button type="button" className="eb" onClick={onSignOut}>Sign out</button></div>
        </div>
      </header>
      <div className="hello"><h1>Hey, {member.name.split(" ")[0]}. Keep moving.</h1>
        <span className="datepill">{new Date(`${today}T12:00:00`).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" })}</span></div>
      {biomeError && <p className="err" role="alert">{biomeError}</p>}
      {view === "bento" ? <>
        <Trail total={total} mates={mates} biome={biome} />
        <SummaryTiles total={myRow.total} logged={myRow.days} goalDays={goalDays} goal={goal} />
        <main className="bento">
        <DayCard date={selected} today={today} steps={byDate.get(selected)?.steps} goal={goal} onSave={saveDay} onGoal={updateGoal} onToday={() => { setSelected(today); setMonth(today.slice(0, 7)); setWeek(weekStart(today)); }} />
        <CalendarTile byDate={byDate} today={today} goal={goal} month={month} selected={selected} onMonth={setMonth} onSelect={setSelected} />
        <WeekTile start={week} entries={entries} userId={member.id} goal={goal} today={today} onShift={(delta) => setWeek(shiftDate(week, delta))} />
        <BoardTile rows={ranking} userId={member.id} />
        <HistoryTile entries={mine} goal={goal} today={today} onEdit={editDate} />
        </main>
      </> : <Journey entries={entries} members={members} userId={member.id} biome={biome} start={start} onBiome={pickBiome} />}
    </div>
  </>;
}

export default function Home() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [loadError, setLoadError] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => { setUser(data.session?.user ?? null); setAuthReady(true); });
    const { data } = supabase.auth.onAuthStateChange((_event, session) => setUser(session?.user ?? null));
    return () => data.subscription.unsubscribe();
  }, []);

  const userId = user?.id;
  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    Promise.all([listMembers(), listEntries(), getGoal(userId)])
      .then(([members, entries, goal]) => { if (!cancelled) { setLoadError(""); setLoaded({ userId, members, entries, goal }); } })
      .catch((failure: unknown) => { if (!cancelled) setLoadError(failure instanceof Error ? failure.message : "Unable to load data."); });
    return () => { cancelled = true; };
  }, [userId]);

  const refreshEntries = useCallback(async () => {
    const entries = await listEntries();
    setLoaded((current) => current && { ...current, entries });
  }, []);

  if (!authReady) return <main className="login"><h1>Step Tracking</h1><p role="status">Loading...</p></main>;

  if (user) {
    const data = loaded?.userId === user.id ? loaded : null;
    const member = data?.members.find((candidate) => candidate.id === user.id);
    if (loadError) return <main className="login"><h1>Step Tracking</h1><p role="alert" className="err">{loadError}</p><button type="button" className="eb" onClick={() => supabase.auth.signOut()}>Sign out</button></main>;
    if (!data) return <main className="login"><h1>Step Tracking</h1><p role="status">Loading...</p></main>;
    if (!member) return <main className="login"><h1>Step Tracking</h1><p role="alert" className="err">Your profile was not found.</p><button type="button" className="eb" onClick={() => supabase.auth.signOut()}>Sign out</button></main>;

    const onSave = async (date: string, steps: number) => {
      const invalid = validateEntry({ date, steps });
      if (invalid) return invalid;
      const failure = await upsertEntry(user.id, date, steps);
      if (failure) return failure;
      try { await refreshEntries(); } catch { return "Saved, but the latest data could not be reloaded."; }
      return null;
    };
    const onGoal = async (goal: number) => {
      const failure = await setGoal(user.id, goal);
      if (!failure) setLoaded((current) => current && { ...current, goal });
      return failure;
    };
    const onBiome = async (biome: Biome) => {
      const failure = await setBiome(user.id, biome);
      if (!failure) setLoaded((current) => current && {
        ...current, members: current.members.map((item) => item.id === user.id ? { ...item, biome } : item),
      });
      return failure;
    };
    return <Dashboard key={member.id} member={member} members={data.members} entries={data.entries} goal={data.goal}
      onSave={onSave} onGoal={onGoal} onBiome={onBiome} onSignOut={() => { setLoaded(null); supabase.auth.signOut(); }} />;
  }

  async function submitAuth(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email")).trim();
    const password = String(form.get("password"));
    setBusy(true);
    setError("");
    setNotice("");
    if (mode === "signin") {
      const { error: failure } = await supabase.auth.signInWithPassword({ email, password });
      if (failure) setError(failure.message);
    } else {
      const displayName = String(form.get("name")).trim();
      const startBiome = String(form.get("biome"));
      const { data, error: failure } = await supabase.auth.signUp({ email, password, options: { data: { display_name: displayName, biome: startBiome } } });
      if (failure) setError(failure.message);
      else if (!data.session) setNotice("Check your email to confirm your account, then sign in.");
    }
    setBusy(false);
  }

  const signup = mode === "signup";
  return <main className="login">
    <div className="login-heading"><div className="logo" aria-hidden="true"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d6a3e" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M2 12h4l3-8 5 16 3-8h5" /></svg></div><h1>Step Tracking</h1></div>
    <form onSubmit={submitAuth} className="tile login-form">
      <h2>{signup ? "Create your account." : "Welcome back."}</h2>
      {signup && <>
        <label className="lbl" htmlFor="name">Display name</label>
        <input id="name" name="name" type="text" autoComplete="name" required maxLength={60} />
        <label className="lbl" htmlFor="biome">Starting biome</label>
        <select id="biome" name="biome" defaultValue="meadow">
          {(Object.keys(biomeNames) as Biome[]).map((id) => <option key={id} value={id}>{biomeNames[id]}</option>)}
        </select>
      </>}
      <label className="lbl" htmlFor="email">Email</label>
      <input id="email" name="email" type="email" autoComplete="email" required />
      <label className="lbl" htmlFor="password">Password</label>
      <input id="password" name="password" type="password" autoComplete={signup ? "new-password" : "current-password"} required minLength={6} />
      <button className="btn" type="submit" disabled={busy}>{signup ? "Sign up" : "Sign in"}</button>
      {error && <p role="alert" className="err">{error}</p>}
      {notice && <p role="status" className="ok">{notice}</p>}
    </form>
    <button type="button" className="eb sample-btn" onClick={() => { setMode(signup ? "signin" : "signup"); setError(""); setNotice(""); }}>
      {signup ? "Have an account? Sign in" : "New here? Create an account"}
    </button>
  </main>;
}


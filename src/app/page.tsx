"use client";

import { useState, useSyncExternalStore, type FormEvent } from "react";
import { ArrowDownToLine, ArrowUpRight, Check, ChevronLeft, ChevronRight, Footprints, LayoutDashboard, LayoutGrid, LogOut, Pencil, Plus, Target, Trophy, TrendingUp } from "lucide-react";
import { MonthlyCalendar, WeeklyChart } from "./activity-charts";
import { BentoOverview, DashboardPanels, type BentoPanel, type DashboardView } from "./bento-overview";
import {
  dailyActivity, dateKey, leaderboard, members, readEntries, saveEntry, shiftDate, weekStart,
  type Member, type StepEntry,
} from "@/lib/challenge";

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

function formatDate(date: string) {
  return new Date(`${date}T12:00:00`).toLocaleDateString("en", {
    month: "short", day: "numeric", year: "numeric",
  });
}

function StepForm({ member, entry, onSave, onCancel }: {
  member: Member;
  entry?: StepEntry;
  onSave: (input: { id?: string; date: string; steps: number }) => void;
  onCancel: () => void;
}) {
  const today = dateKey(new Date());
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    onSave({ id: entry?.id, date: String(values.get("date")), steps: Number(values.get("steps")) });
  }
  return (
    <form onSubmit={submit} className="entry-form">
      <div className="panel-heading"><div><p className="eyebrow">YOUR NEXT SMALL WIN</p><h2>{entry ? "Edit entry" : "Log your steps"}</h2></div><span className="panel-icon"><Footprints size={22} /></span></div>
      <label htmlFor="entry-date">Date</label>
      <input id="entry-date" name="date" type="date" max={today} defaultValue={entry?.date ?? today} autoFocus={Boolean(entry)} required />
      <label htmlFor="entry-steps">Steps</label>
      <input id="entry-steps" name="steps" type="number" min="0" max="100000" step="1" placeholder="0" defaultValue={entry?.steps ?? ""} required />
      <div className="actions">
        <button className="primary" type="submit">{entry ? <Check size={17} /> : <Plus size={17} />}{entry ? "Save changes" : "Add steps"}</button>
        {entry && <button type="button" onClick={onCancel}>Cancel</button>}
      </div>
      <div className="entry-member"><span className="avatar small">{member.name.split(" ").map((part) => part[0]).join("")}</span><span>{member.name}</span><span className="member-status">Personal entry</span></div>
    </form>
  );
}

function Dashboard({ member, entries, onSignOut }: {
  member: Member;
  entries: StepEntry[];
  onSignOut: () => void;
}) {
  const today = dateKey(new Date());
  const [week, setWeek] = useState(weekStart(today));
  const [editingId, setEditingId] = useState<string | undefined>();
  const [formVersion, setFormVersion] = useState(0);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [month, setMonth] = useState(today.slice(0, 7));
  const [selectedPanel, setSelectedPanel] = useState<BentoPanel | null>(null);
  const viewKey = `step-tracking.view.${member.id}.v1`;
  const rawView = useSyncExternalStore(subscribe, () => {
    try { return localStorage.getItem(viewKey) ?? "bento"; }
    catch { return "bento"; }
  }, () => "bento");
  const view: DashboardView = rawView === "dashboard" ? "dashboard" : "bento";
  const goalKey = `step-tracking.goal.${member.id}.v1`;
  const rawGoal = useSyncExternalStore(subscribe, () => {
    try { return localStorage.getItem(goalKey) ?? "8000"; }
    catch { return "8000"; }
  }, () => "8000");
  const goal = Number.isSafeInteger(Number(rawGoal)) && Number(rawGoal) > 0 && Number(rawGoal) <= 100000 ? Number(rawGoal) : 8000;
  const start = weekStart(week);
  const end = shiftDate(start, 6);
  const ranking = leaderboard(entries, week);
  const ownEntries = entries.filter((entry) => entry.userId === member.id)
    .sort((first, second) => second.date.localeCompare(first.date));
  const editing = ownEntries.find((entry) => entry.id === editingId);
  const myWeek = ranking.find((row) => row.id === member.id)!;
  const weekDays = dailyActivity(entries, member.id, start, 7);
  const successfulDays = weekDays.filter((day) => day.logged && day.steps >= goal && day.date <= today).length;
  const peakSteps = Math.max(1, ...weekDays.map((day) => day.steps));
  const teamTotal = ranking.reduce((total, row) => total + row.total, 0);

  function updateGoal(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next = Number(new FormData(event.currentTarget).get("goal"));
    if (!Number.isSafeInteger(next) || next < 1 || next > 100000) return;
    try {
      localStorage.setItem(goalKey, String(next));
      window.dispatchEvent(new Event(changeEvent));
      setError("");
      setNotice("Daily goal updated.");
    } catch { setError("Unable to save your goal. Check browser storage permissions."); }
  }

  function resetForm() {
    setEditingId(undefined);
    setFormVersion((current) => current + 1);
  }

  function openPanel(panel: BentoPanel) {
    setError("");
    setNotice("");
    if (panel === "entry") {
      setEditingId(ownEntries.find((entry) => entry.date === today)?.id);
      setFormVersion((current) => current + 1);
    }
    setSelectedPanel(panel);
  }

  function closePanel() {
    setSelectedPanel(null);
    resetForm();
    setError("");
    setNotice("");
  }

  function changeView(next: DashboardView) {
    try {
      localStorage.setItem(viewKey, next);
      window.dispatchEvent(new Event(changeEvent));
      closePanel();
    } catch { setError("Unable to save your view. Check browser storage permissions."); }
  }

  function save(input: { id?: string; date: string; steps: number }) {
    setNotice("");
    setError("");
    try {
      const current = readEntries(entriesSnapshot());
      const next = saveEntry(current, sessionSnapshot(), input);
      localStorage.setItem(entriesKey, JSON.stringify(next));
      window.dispatchEvent(new Event(changeEvent));
      setWeek(weekStart(input.date));
      setMonth(input.date.slice(0, 7));
      resetForm();
      setNotice(input.id ? "Entry updated." : "Steps added.");
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Unable to save steps. Please try again.");
    }
  }

  const weekControls = <div className="week-controls"><button className="icon-button" title="Previous week" aria-label="Previous week" onClick={() => setWeek(shiftDate(start, -7))}><ChevronLeft size={18} /></button><label className="week-picker"><span className="sr-only">Week containing</span><input aria-label="Week containing" type="date" value={week} required onChange={(event) => { if (event.target.value) setWeek(event.target.value); }} /></label><button className="icon-button" title="Next week" aria-label="Next week" onClick={() => setWeek(shiftDate(start, 7))}><ChevronRight size={18} /></button><button className="text-button" onClick={() => setWeek(weekStart(today))}>This week</button></div>;

  return (
    <main className="shell">
      <header className="topbar">
        <div className="brand"><span className="brand-mark"><Footprints size={24} strokeWidth={2.2} /></span><div><h1>Step Tracking<span className="brand-period">.</span></h1><p>THE TEAM STEP CHALLENGE</p></div></div>
        <div className="view-toggle" role="group" aria-label="Dashboard view"><button type="button" aria-pressed={view === "bento"} onClick={() => changeView("bento")}><LayoutGrid size={15} />Bento</button><button type="button" aria-pressed={view === "dashboard"} onClick={() => changeView("dashboard")}><LayoutDashboard size={15} />Dashboard</button></div>
        <div className="account"><span className="badge">Local demo</span><span className="avatar">{member.name.split(" ").map((part) => part[0]).join("")}</span><span className="account-name">{member.name}</span><button className="icon-button" title="Sign out" aria-label="Sign out" onClick={onSignOut}><LogOut size={18} /></button></div>
      </header>
      <section className="week-heading" aria-labelledby="week-title">
        <div><p className="eyebrow">YOUR DAILY DOSE OF MOMENTUM</p><h2 id="week-title">Hey, {member.name.split(" ")[0]}. Keep moving.</h2><p className="week-range">{formatDate(start)} <span>to</span> {formatDate(end)}</p></div>
        {weekControls}
      </section>
      {view === "bento" && !selectedPanel && error && <p role="alert" className="error view-error">{error}</p>}
      {view === "dashboard" && <div className="stats-grid">
        <dl className="stat-card total-stat"><dt><span>Total steps</span><Footprints size={19} /></dt><dd>{myWeek.total.toLocaleString()}</dd><div className="stat-detail"><span>{myWeek.days} of 7 days logged</span><ArrowUpRight size={17} /></div></dl>
        <dl className="stat-card"><dt><span>7-day average</span><TrendingUp size={19} /></dt><dd>{Math.round(myWeek.total / 7).toLocaleString()}<span>steps</span></dd><div className="stat-detail"><span>Selected week</span><span className="mini-bars" aria-hidden="true">{weekDays.map((day) => <i key={day.date} style={{ height: `${day.steps / peakSteps * 20}px` }} />)}</span></div></dl>
        <dl className="stat-card rank-stat"><dt><span>Your ranking</span><Trophy size={19} /></dt><dd>{myWeek.total ? `#${myWeek.rank}` : "-"}<span>of {members.length}</span></dd><div className="stat-detail"><span>{teamTotal.toLocaleString()} team steps</span><span className="stat-tag">Together</span></div></dl>
        <dl className="stat-card"><dt><span>Goal days</span><Target size={19} /></dt><dd>{successfulDays}<span>/ 7 days</span></dd><div className="goal-track" aria-label={`${successfulDays} of 7 days reached your goal`}><span style={{ width: `${successfulDays / 7 * 100}%` }} /></div><div className="stat-detail"><span>{goal.toLocaleString()} steps per day</span></div></dl>
      </div>}
      <DashboardPanels view={view} selected={selectedPanel} onClose={closePanel} weekControls={weekControls}
        overview={<BentoOverview entries={entries} member={member} start={start} month={month} goal={goal} weeklyTotal={myWeek.total} rank={myWeek.total ? myWeek.rank : null} teamTotal={teamTotal} ownEntryCount={ownEntries.length} successfulDays={successfulDays} onOpen={openPanel} />}
        goalPanel={<section className="goal-detail" aria-labelledby="goal-detail-title"><span className="panel-icon"><Target size={24} /></span><h2 id="goal-detail-title">Your daily target</h2><p className="muted">{successfulDays} of 7 days reached your goal this week.</p><form className="expanded-goal-form" onSubmit={updateGoal}><label htmlFor="expanded-daily-goal">Daily step goal</label><input key={goal} id="expanded-daily-goal" name="goal" type="number" min="1" max="100000" step="1" defaultValue={goal} required /><button className="primary" type="submit"><Check size={17} />Save daily goal</button></form>{notice && <p role="status" className="notice"><Check size={15} />{notice}</p>}{error && <p role="alert" className="error">{error}</p>}</section>}
      >
        <WeeklyChart entries={entries} userId={member.id} goal={goal} start={start} />
        <MonthlyCalendar entries={entries} userId={member.id} goal={goal} month={month} onMonthChange={setMonth} />
        <section className="bento-card leaderboard" aria-labelledby="leaderboard-title">
          <div className="panel-heading"><div><p className="eyebrow">BETTER TOGETHER</p><h2 id="leaderboard-title">Weekly leaderboard</h2></div><span className="panel-icon yellow"><Trophy size={21} /></span></div>
          <div className="table-scroll"><table>
            <thead><tr><th scope="col">Rank</th><th scope="col">Teammate</th><th scope="col">Days</th><th scope="col" className="number">Steps</th></tr></thead>
            <tbody>{ranking.map((row) => <tr key={row.id} className={row.id === member.id ? "current-user" : ""}>
              <td><span className={`rank-number${row.total && row.rank === 1 ? " first" : ""}`}>{row.total && row.rank === 1 ? <Trophy size={15} aria-label="First place" /> : row.total ? String(row.rank).padStart(2, "0") : "-"}</span></td>
              <th scope="row"><span className="teammate"><span className={`avatar small avatar-${row.id}`}>{row.name.split(" ").map((part) => part[0]).join("")}</span><span>{row.name} {row.id === member.id && <span className="you">You</span>}</span></span></th>
              <td className="muted">{row.days}/7</td><td className="number step-number">{row.total.toLocaleString()}</td>
            </tr>)}</tbody>
          </table></div>
          {ranking.every((row) => row.days === 0) && <p className="empty">No steps logged for this week yet.</p>}
          <div className="leaderboard-footer"><span className="live-dot" />{members.length} teammates <span className="muted">/</span> {teamTotal.toLocaleString()} steps together</div>
        </section>
        <section className="bento-card entry-panel" aria-label="Your step entry">
          <StepForm key={`${member.id}:${editingId ?? "new"}:${formVersion}`} member={member} entry={editing} onSave={save} onCancel={resetForm} />
          {notice && <p role="status" className="notice"><Check size={15} />{notice}</p>}
          {error && <p role="alert" className="error">{error}</p>}
        </section>
      <section className="bento-card history" aria-labelledby="history-title">
        <div className="panel-heading history-heading"><div><p className="eyebrow">THE SMALL WINS</p><h2 id="history-title">My entries <span className="count-badge">{ownEntries.length}</span></h2></div><form className="goal-control" onSubmit={updateGoal}><label htmlFor="daily-goal"><Target size={15} />Daily goal</label><div className="goal-input"><input key={goal} id="daily-goal" name="goal" aria-label="Daily step goal" type="number" min="1" max="100000" step="1" defaultValue={goal} required /><button className="icon-button" type="submit" title="Save daily goal" aria-label="Save daily goal"><Check size={16} /></button></div></form></div>
        {view === "bento" && notice && <p role="status" className="notice"><Check size={15} />{notice}</p>}
        {view === "bento" && error && <p role="alert" className="error">{error}</p>}
        {ownEntries.length ? <div className="table-scroll"><table>
          <thead><tr><th scope="col">Date</th><th scope="col">Daily goal</th><th scope="col" className="number">Steps</th><th scope="col"><span className="sr-only">Actions</span></th></tr></thead>
          <tbody>{ownEntries.map((entry) => <tr key={entry.id}>
            <th scope="row">{formatDate(entry.date)}</th><td><span className={`entry-status ${entry.steps >= goal ? "complete" : "in-progress"}`}>{entry.steps >= goal ? <Check size={13} /> : <ArrowUpRight size={13} />}{entry.steps >= goal ? "Reached" : "Below goal"}</span></td><td className="number step-number">{entry.steps.toLocaleString()}</td>
            <td className="number"><button className="icon-button" title={`Edit steps for ${formatDate(entry.date)}`} aria-label={`Edit steps for ${formatDate(entry.date)}`} onClick={() => {
              setEditingId(entry.id); setError(""); setNotice("");
              if (view === "bento") setSelectedPanel("entry");
              else document.querySelector(".entry-panel")?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth", block: "center" });
            }}><Pencil size={16} /></button></td>
          </tr>)}</tbody>
        </table></div> : <div className="history-empty"><ArrowDownToLine size={25} /><p>No steps logged yet.</p></div>}
      </section>
      </DashboardPanels>
      <footer className="page-footer"><span><Footprints size={14} />A little progress, every day.</span><span>Step Tracking / Team Challenge</span></footer>
    </main>
  );
}

export default function Home() {
  const raw = useSyncExternalStore(subscribe, entriesSnapshot, serverSnapshot);
  const session = useSyncExternalStore(subscribe, sessionSnapshot, serverSnapshot);
  const [error, setError] = useState("");
  if (raw === null || session === null) return <main className="shell"><h1>Step Tracking</h1><p role="status">Loading...</p></main>;
  let entries: StepEntry[];
  try { entries = readEntries(raw); }
  catch {
    return <main className="shell"><h1>Step Tracking</h1><p role="alert" className="error">Saved entries could not be loaded. Enable browser storage or restore valid data for this site, then reload. Your existing data has not been overwritten.</p></main>;
  }
  const member = members.find((candidate) => candidate.id === session);
  function signOut() {
    try {
      sessionStorage.removeItem(sessionKey);
      window.dispatchEvent(new Event(changeEvent));
      setError("");
    } catch { setError("Unable to sign out. Check browser storage permissions."); }
  }
  if (member) return <><Dashboard key={member.id} member={member} entries={entries} onSignOut={signOut} />{error && <p className="shell error" role="alert">{error}</p>}</>;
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
  return <main className="login-shell">
    <div className="login-heading"><span className="brand-mark"><Footprints size={28} /></span><p className="eyebrow">THE TEAM STEP CHALLENGE</p><h1>Step Tracking<span className="brand-period">.</span></h1><span className="badge">Local demo</span></div>
    <form onSubmit={signIn} className="login-form">
      <h2>Welcome back.</h2>
      <label htmlFor="member">Demo account</label>
      <select id="member" name="member" defaultValue="" required>
        <option value="" disabled>Select your account</option>
        {members.map((candidate) => <option key={candidate.id} value={candidate.id}>{candidate.name} ({candidate.email})</option>)}
      </select>
      <button className="primary" type="submit">Sign in</button>
      {error && <p role="alert" className="error">{error}</p>}
    </form>
  </main>;
}

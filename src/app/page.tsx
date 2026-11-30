"use client";

import { useState, useSyncExternalStore, type FormEvent } from "react";
import {
  dateKey, leaderboard, members, readEntries, saveEntry, shiftDate, weekStart,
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
      <h2>{entry ? "Edit entry" : "Add daily steps"}</h2>
      <p className="muted">{member.name}</p>
      <label htmlFor="entry-date">Date</label>
      <input id="entry-date" name="date" type="date" max={today} defaultValue={entry?.date ?? today} autoFocus={Boolean(entry)} required />
      <label htmlFor="entry-steps">Steps</label>
      <input id="entry-steps" name="steps" type="number" min="0" max="100000" step="1" placeholder="0" defaultValue={entry?.steps ?? ""} required />
      <div className="actions">
        <button className="primary" type="submit">{entry ? "Save changes" : "Add steps"}</button>
        {entry && <button type="button" onClick={onCancel}>Cancel</button>}
      </div>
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
  const start = weekStart(week);
  const end = shiftDate(start, 6);
  const ranking = leaderboard(entries, week);
  const ownEntries = entries.filter((entry) => entry.userId === member.id)
    .sort((first, second) => second.date.localeCompare(first.date));
  const editing = ownEntries.find((entry) => entry.id === editingId);
  const myWeek = ranking.find((row) => row.id === member.id)!;

  function resetForm() {
    setEditingId(undefined);
    setFormVersion((current) => current + 1);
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
      resetForm();
      setNotice(input.id ? "Entry updated." : "Steps added.");
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Unable to save steps. Please try again.");
    }
  }

  return (
    <main className="shell">
      <header className="topbar">
        <div><p className="eyebrow">Team Challenge <span className="badge">Local demo</span></p><h1>Step Tracking</h1></div>
        <div className="account"><span>{member.name}</span><button onClick={onSignOut}>Sign out</button></div>
      </header>
      <section className="week-heading" aria-labelledby="week-title">
        <div><h2 id="week-title">Weekly standings</h2><p className="muted">{formatDate(start)} to {formatDate(end)}</p></div>
        <label className="week-picker">Week containing<input aria-label="Week containing" type="date" value={week} required onChange={(event) => { if (event.target.value) setWeek(event.target.value); }} /></label>
      </section>
      <dl className="summary">
        <div><dt>Your steps</dt><dd>{myWeek.total.toLocaleString()}</dd></div>
        <div><dt>Your rank</dt><dd>{myWeek.total ? `#${myWeek.rank}` : "Not ranked"}</dd></div>
        <div><dt>Days logged</dt><dd>{myWeek.days} <span>/ 7</span></dd></div>
      </dl>
      <div className="workspace">
        <section className="leaderboard" aria-labelledby="leaderboard-title">
          <h2 id="leaderboard-title">Weekly leaderboard</h2>
          <div className="table-scroll"><table>
            <thead><tr><th scope="col">Rank</th><th scope="col">Teammate</th><th scope="col">Days</th><th scope="col" className="number">Steps</th></tr></thead>
            <tbody>{ranking.map((row) => <tr key={row.id} className={row.id === member.id ? "current-user" : ""}>
              <td>{row.total ? row.rank : "-"}</td>
              <th scope="row">{row.name} {row.id === member.id && <span className="you">You</span>}</th>
              <td>{row.days}</td><td className="number">{row.total.toLocaleString()}</td>
            </tr>)}</tbody>
          </table></div>
          {ranking.every((row) => row.days === 0) && <p className="empty">No steps logged for this week yet.</p>}
        </section>
        <section className="entry-panel" aria-label="Your step entry">
          <StepForm key={`${member.id}:${editingId ?? "new"}:${formVersion}`} member={member} entry={editing} onSave={save} onCancel={resetForm} />
          <p role="status" className="notice">{notice}</p>
          {error && <p role="alert" className="error">{error}</p>}
        </section>
      </div>
      <section className="history" aria-labelledby="history-title">
        <h2 id="history-title">My entries</h2>
        {ownEntries.length ? <div className="table-scroll"><table>
          <thead><tr><th scope="col">Date</th><th scope="col" className="number">Steps</th><th scope="col"><span className="sr-only">Actions</span></th></tr></thead>
          <tbody>{ownEntries.map((entry) => <tr key={entry.id}>
            <th scope="row">{formatDate(entry.date)}</th><td className="number">{entry.steps.toLocaleString()}</td>
            <td className="number"><button aria-label={`Edit steps for ${formatDate(entry.date)}`} onClick={() => {
              setEditingId(entry.id); setError(""); setNotice("");
            }}>Edit</button></td>
          </tr>)}</tbody>
        </table></div> : <p className="empty">You haven&apos;t logged any steps yet.</p>}
      </section>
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
    <div className="login-heading"><p className="eyebrow">Team Challenge <span className="badge">Local demo</span></p><h1>Step Tracking</h1></div>
    <form onSubmit={signIn} className="login-form">
      <h2>Sign in</h2>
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

"use client";

import { Children, useEffect, useRef, type ReactNode } from "react";
import { Area, AreaChart, ResponsiveContainer } from "recharts";
import { ArrowUpRight, CalendarDays, Footprints, History, Plus, Target, Trophy, X } from "lucide-react";
import { dailyActivity, dateKey, members, type Member, type StepEntry } from "@/lib/challenge";

export type BentoPanel = "weekly" | "monthly" | "goal" | "leaderboard" | "entry" | "history";
export type DashboardView = "bento" | "dashboard";

const panelTitles: Record<BentoPanel, string> = {
  weekly: "Weekly activity",
  monthly: "Monthly consistency",
  goal: "Daily goal",
  leaderboard: "Weekly leaderboard",
  entry: "Your step entry",
  history: "My entries",
};

export function BentoOverview({ entries, member, start, month, goal, weeklyTotal, rank, teamTotal, ownEntryCount, successfulDays, onOpen }: {
  entries: StepEntry[];
  member: Member;
  start: string;
  month: string;
  goal: number;
  weeklyTotal: number;
  rank: number | null;
  teamTotal: number;
  ownEntryCount: number;
  successfulDays: number;
  onOpen: (panel: BentoPanel) => void;
}) {
  const days = dailyActivity(entries, member.id, start, 7);
  const first = new Date(`${month}-01T12:00:00`);
  const dayCount = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const monthDays = dailyActivity(entries, member.id, `${month}-01`, dayCount);
  const today = dateKey(new Date());
  const monthSuccess = monthDays.filter((day) => day.logged && day.steps >= goal && day.date <= today).length;
  const monthLabel = first.toLocaleDateString("en", { month: "long", year: "numeric" });
  const todayEntry = entries.find((entry) => entry.userId === member.id && entry.date === today);

  return <div className="compact-bento" aria-label="Activity bento overview">
    <button type="button" className="overview-tile overview-weekly" aria-label="Expand weekly activity" aria-haspopup="dialog" onClick={() => onOpen("weekly")}>
      <span className="tile-heading"><span><Footprints size={19} />My week</span><ArrowUpRight size={20} /></span>
      <span className="tile-value">{weeklyTotal.toLocaleString()}<span>steps</span></span>
      <span className="tile-caption">{days.filter((day) => day.logged).length} days logged this week</span>
      <span className="overview-chart" aria-hidden="true">
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <AreaChart data={days} margin={{ top: 15, right: 3, bottom: 3, left: 3 }} accessibilityLayer={false}>
            <Area type="monotone" dataKey="steps" stroke="var(--accent)" fill="var(--accent)" fillOpacity={0.08} strokeWidth={3} isAnimationActive={false} />
          </AreaChart>
        </ResponsiveContainer>
      </span>
      <span className="overview-weekdays" aria-hidden="true">{days.map((day) => <span key={day.date}>{new Date(`${day.date}T12:00:00`).toLocaleDateString("en", { weekday: "short" })}</span>)}</span>
    </button>
    <button type="button" className="overview-tile overview-month" aria-label="Expand monthly consistency" aria-haspopup="dialog" onClick={() => onOpen("monthly")}>
      <span className="tile-heading"><span><CalendarDays size={18} />{monthLabel}</span><ArrowUpRight size={19} /></span>
      <span className="month-preview"><span><strong>{monthSuccess}<small> / {dayCount}</small></strong><span className="tile-caption">successful days</span></span><span className="mini-calendar" aria-hidden="true">{monthDays.map((day) => <i key={day.date} className={day.logged && day.steps >= goal && day.date <= today ? "hit" : day.logged ? "partial" : ""} />)}</span></span>
    </button>
    <button type="button" className="overview-tile overview-goal" aria-label="Expand daily goal" aria-haspopup="dialog" onClick={() => onOpen("goal")}>
      <span className="tile-heading"><span><Target size={18} />Daily goal</span><ArrowUpRight size={19} /></span>
      <span className="goal-preview"><span><strong>{goal.toLocaleString()}</strong><span className="tile-caption">steps per day</span></span><span className="goal-ring" style={{ background: `conic-gradient(var(--accent) ${successfulDays / 7 * 100}%, #e5ebe0 0)` }}><span>{successfulDays}<small>/ 7</small></span></span></span>
      <span className="tile-caption">Goal days this week</span>
    </button>
    <button type="button" className="overview-tile overview-entry" aria-label={todayEntry ? "Expand today's step entry" : "Expand add daily steps"} aria-haspopup="dialog" onClick={() => onOpen("entry")}>
      <span className="tile-heading"><span><Plus size={18} />Daily steps</span><ArrowUpRight size={19} /></span>
      <span className="entry-preview-icon" aria-hidden="true"><Footprints size={40} strokeWidth={1.5} /></span>
      <span className="tile-bottom"><strong>{todayEntry ? `${todayEntry.steps.toLocaleString()} today` : "Log a little progress"}</strong><span className="tile-caption">{todayEntry ? "Your latest daily entry" : "One day. One small win."}</span></span>
    </button>
    <button type="button" className="overview-tile overview-ranking" aria-label="Expand weekly leaderboard" aria-haspopup="dialog" onClick={() => onOpen("leaderboard")}>
      <span className="tile-heading"><span><Trophy size={18} />Leaderboard</span><ArrowUpRight size={19} /></span>
      <span className="tile-value">{rank ? `#${rank}` : "-"}<span>{rank ? "your rank" : "not ranked yet"}</span></span>
      <span className="tile-caption">{teamTotal.toLocaleString()} team steps this week</span>
      <span className="tile-teammates" aria-hidden="true">{members.map((teammate) => <span key={teammate.id} className={`avatar avatar-${teammate.id}`}>{teammate.name.split(" ").map((part) => part[0]).join("")}</span>)}</span>
    </button>
    <button type="button" className="overview-tile overview-history" aria-label="Expand my entries" aria-haspopup="dialog" onClick={() => onOpen("history")}>
      <span className="tile-heading"><span><History size={18} />My entries</span><ArrowUpRight size={19} /></span>
      <span className="tile-value">{ownEntryCount}<span>days recorded</span></span>
      <span className="history-preview" aria-hidden="true">{entries.filter((entry) => entry.userId === member.id).sort((firstEntry, secondEntry) => secondEntry.date.localeCompare(firstEntry.date)).slice(0, 3).map((entry) => <span key={entry.id}><span>{new Date(`${entry.date}T12:00:00`).toLocaleDateString("en", { month: "short", day: "numeric" })}</span><strong>{entry.steps.toLocaleString()}</strong></span>)}</span>
    </button>
  </div>;
}

function ExpandedPanel({ panel, onClose, controls, children }: {
  panel: BentoPanel;
  onClose: () => void;
  controls?: ReactNode;
  children: ReactNode;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = dialogRef.current;
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    dialog?.showModal();
    return () => {
      dialog?.close();
      if (previousFocus?.isConnected) previousFocus.focus();
    };
  }, []);

  return <dialog ref={dialogRef} className={`expanded-dialog expanded-${panel}`} aria-labelledby="expanded-title" onCancel={(event) => { event.preventDefault(); onClose(); }} onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <div className="expanded-inner">
      <header className="expanded-heading"><div><p className="eyebrow">STEP TRACKING</p><h2 id="expanded-title">{panelTitles[panel]}</h2></div><button className="icon-button" type="button" title="Close expanded view" aria-label="Close expanded view" autoFocus onClick={onClose}><X size={20} /></button></header>
      {controls && <div className="expanded-controls">{controls}</div>}
      <div className="expanded-content">{children}</div>
    </div>
  </dialog>;
}

export function DashboardPanels({ view, selected, onClose, overview, goalPanel, weekControls, children }: {
  view: DashboardView;
  selected: BentoPanel | null;
  onClose: () => void;
  overview: ReactNode;
  goalPanel: ReactNode;
  weekControls: ReactNode;
  children: ReactNode;
}) {
  if (view === "dashboard") return <div className="bento-grid">{children}</div>;
  const panels = Children.toArray(children);
  const indexes = { weekly: 0, monthly: 1, leaderboard: 2, entry: 3, history: 4 };
  return <>{overview}{selected && <ExpandedPanel panel={selected} onClose={onClose} controls={selected === "weekly" || selected === "leaderboard" ? weekControls : undefined}>
    {selected === "goal" ? goalPanel : panels[indexes[selected]]}
  </ExpandedPanel>}</>;
}
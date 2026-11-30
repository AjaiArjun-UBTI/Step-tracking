"use client";

import { Bar, BarChart, CartesianGrid, Cell, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ArrowDownRight, ArrowUpRight, CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { dailyActivity, dateKey, shiftDate, type StepEntry } from "@/lib/challenge";

type ActivityProps = { entries: StepEntry[]; userId: string; goal: number };

export function WeeklyChart({ entries, userId, goal, start }: ActivityProps & { start: string }) {
  const days = dailyActivity(entries, userId, start, 7);
  const data = days.map((day) => ({
    ...day,
    label: new Date(`${day.date}T12:00:00`).toLocaleDateString("en", { weekday: "short" }),
  }));
  const total = days.reduce((sum, day) => sum + day.steps, 0);
  const previous = dailyActivity(entries, userId, shiftDate(start, -7), 7).reduce((sum, day) => sum + day.steps, 0);
  const change = previous ? Math.round((total - previous) / previous * 100) : null;

  return <section className="bento-card weekly-card" aria-labelledby="activity-title">
    <div className="panel-heading">
      <div><p className="eyebrow">ONE DAY AT A TIME</p><h2 id="activity-title">Weekly activity</h2></div>
      {change !== null && <span className={`trend ${change < 0 ? "trend-down" : ""}`}>
        {change < 0 ? <ArrowDownRight size={15} /> : <ArrowUpRight size={15} />}
        {Math.abs(change)}% <span>vs. last week</span>
      </span>}
    </div>
    <div className="chart-total">{total.toLocaleString()} <span>steps this week</span></div>
    <div className="weekly-chart" role="img" aria-label={`Your steps for the selected week. Daily goal: ${goal.toLocaleString()} steps. ${data.map((day) => `${day.label} ${day.date}: ${day.steps} steps${day.logged ? "" : ", not logged"}`).join(". ")}`}>
      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
        <BarChart data={data} margin={{ top: 16, right: 8, left: -20, bottom: 0 }} accessibilityLayer>
          <CartesianGrid vertical={false} stroke="var(--chart-grid)" strokeDasharray="3 4" />
          <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: "var(--muted)", fontSize: 12 }} dy={8} />
          <YAxis axisLine={false} tickLine={false} tick={{ fill: "var(--muted)", fontSize: 11 }} tickFormatter={(value: number) => value >= 1000 ? `${value / 1000}k` : String(value)} domain={[0, (maximum: number) => Math.max(maximum, goal) * 1.15]} />
          <Tooltip cursor={{ fill: "var(--chart-hover)", radius: 5 }} contentStyle={{ borderRadius: 8, border: "1px solid var(--border)", background: "var(--surface)", color: "var(--text)", fontSize: 13 }} formatter={(value) => [`${Number(value).toLocaleString()} steps`, "Activity"]} labelFormatter={(_, payload) => payload[0]?.payload.date ?? ""} />
          <ReferenceLine y={goal} stroke="var(--chart-goal)" strokeDasharray="5 5" />
          <Bar dataKey="steps" maxBarSize={38} radius={[5, 5, 0, 0]} isAnimationActive={false}>
            {data.map((day) => <Cell key={day.date} fill={day.steps >= goal ? "var(--accent)" : "var(--rose)"} />)}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
    <div className="chart-legend"><span><i className="legend-dot green" />Goal reached</span><span><i className="legend-dot rose" />Below goal</span><span><i className="legend-line" />Daily goal</span></div>
    {!days.some((day) => day.logged) && <p className="chart-empty">No entries this week yet.</p>}
  </section>;
}

export function MonthlyCalendar({ entries, userId, goal, month, onMonthChange }: ActivityProps & {
  month: string;
  onMonthChange: (month: string) => void;
}) {
  const first = `${month}-01`;
  const firstDate = new Date(`${first}T12:00:00`);
  const count = new Date(firstDate.getFullYear(), firstDate.getMonth() + 1, 0).getDate();
  const offset = (firstDate.getDay() + 6) % 7;
  const days = dailyActivity(entries, userId, first, count);
  const today = dateKey(new Date());
  const successful = days.filter((day) => day.logged && day.steps >= goal && day.date <= today).length;
  const logged = days.filter((day) => day.logged).length;
  const monthLabel = firstDate.toLocaleDateString("en", { month: "long", year: "numeric" });
  function moveMonth(amount: number) {
    const date = new Date(`${first}T12:00:00`);
    date.setMonth(date.getMonth() + amount);
    const next = dateKey(date).slice(0, 7);
    if (next >= "1900-01" && next <= "9999-12") onMonthChange(next);
  }

  return <section className="bento-card month-card" aria-labelledby="month-title">
    <div className="panel-heading"><div><p className="eyebrow">SHOWING UP ADDS UP</p><h2 id="month-title">Monthly consistency</h2></div><CalendarDays className="muted-icon" size={21} /></div>
    <div className="month-stat"><strong>{successful}<span> / {count}</span></strong><span>successful days</span></div>
    <div className="month-navigation">
      <button className="icon-button" type="button" title="Previous month" aria-label="Previous month" disabled={month === "1900-01"} onClick={() => moveMonth(-1)}><ChevronLeft size={17} /></button>
      <label className="month-select"><span className="sr-only">Activity month</span><input aria-label="Activity month" type="month" value={month} min="1900-01" max="9999-12" onChange={(event) => { if (/^[1-9]\d{3}-\d{2}$/.test(event.target.value) && event.target.value >= "1900-01") onMonthChange(event.target.value); }} /></label>
      <button className="icon-button" type="button" title="Next month" aria-label="Next month" disabled={month === "9999-12"} onClick={() => moveMonth(1)}><ChevronRight size={17} /></button>
    </div>
    <div className="calendar-weekdays" aria-hidden="true">{["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => <span key={day}>{day.slice(0, 1)}</span>)}</div>
    <ol className="calendar-grid" aria-label={`${monthLabel} daily activity`}>
      {Array.from({ length: offset }, (_, index) => <li key={`blank-${index}`} aria-hidden="true" />)}
      {days.map((day, index) => {
        const reached = day.logged && day.steps >= goal && day.date <= today;
        const label = `${day.date}: ${day.logged ? `${day.steps.toLocaleString()} steps${reached ? ", goal reached" : ", below goal"}` : day.date > today ? "upcoming" : "not logged"}`;
        return <li key={day.date}><span tabIndex={0} className={`calendar-day${reached ? " reached" : day.logged ? " logged" : ""}${day.date === today ? " today" : ""}${day.date > today ? " upcoming" : ""}`} aria-label={label} data-tooltip={label}>{index + 1}</span></li>;
      })}
    </ol>
    <div className="month-footer"><span><i className="legend-dot green" />{goal.toLocaleString()}+ steps</span><span>{logged} days logged</span></div>
  </section>;
}
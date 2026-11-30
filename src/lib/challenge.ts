export type Member = { id: string; name: string; email: string };
export type StepEntry = { id: string; userId: string; date: string; steps: number };

export const members: Member[] = [
  { id: "alex", name: "Alex Morgan", email: "alex@example.com" },
  { id: "jordan", name: "Jordan Lee", email: "jordan@example.com" },
  { id: "sam", name: "Sam Taylor", email: "sam@example.com" },
  { id: "priya", name: "Priya Shah", email: "priya@example.com" },
];

export function dateKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function isDateKey(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    dateKey(new Date(`${value}T12:00:00`)) === value;
}

export function shiftDate(value: string, days: number): string {
  const date = new Date(`${value}T12:00:00`);
  date.setDate(date.getDate() + days);
  return dateKey(date);
}

export function weekStart(value: string): string {
  const day = new Date(`${value}T12:00:00`).getDay();
  return shiftDate(value, -((day + 6) % 7));
}

export function dailyActivity(entries: StepEntry[], userId: string, start: string, days: number) {
  return Array.from({ length: days }, (_, index) => {
    const date = shiftDate(start, index);
    const entry = entries.find((candidate) => candidate.userId === userId && candidate.date === date);
    return { date, steps: entry?.steps ?? 0, logged: Boolean(entry) };
  });
}

export function leaderboard(entries: StepEntry[], week: string) {
  const start = weekStart(week);
  const end = shiftDate(start, 6);
  const rows = members.map((member) => {
    const weeklyEntries = entries.filter(
      (entry) => entry.userId === member.id && entry.date >= start && entry.date <= end,
    );
    return {
      ...member,
      total: weeklyEntries.reduce((total, entry) => total + entry.steps, 0),
      days: weeklyEntries.length,
    };
  }).sort((first, second) => second.total - first.total || first.name.localeCompare(second.name));
  return rows.map((row) => ({
    ...row,
    rank: rows.findIndex((other) => other.total === row.total) + 1,
  }));
}

export function saveEntry(
  entries: StepEntry[],
  userId: string,
  input: { id?: string; date: string; steps: number },
  today = dateKey(new Date()),
): StepEntry[] {
  if (!members.some((member) => member.id === userId)) {
    throw new Error("Sign in before saving steps.");
  }
  const existing = input.id ? entries.find((entry) => entry.id === input.id) : undefined;
  if (input.id && (!existing || existing.userId !== userId)) {
    throw new Error("You can only edit your own entries.");
  }
  if (!isDateKey(input.date) || input.date > today) {
    throw new Error("Choose a valid date that is not in the future.");
  }
  if (!Number.isSafeInteger(input.steps) || input.steps < 0 || input.steps > 100000) {
    throw new Error("Enter a whole number of steps between 0 and 100,000.");
  }
  if (entries.some((entry) => entry.userId === userId && entry.date === input.date && entry.id !== input.id)) {
    throw new Error("You already have an entry for this date. Edit that entry instead.");
  }
  const entry: StepEntry = {
    id: existing?.id ?? crypto.randomUUID(),
    userId,
    date: input.date,
    steps: input.steps,
  };
  return existing
    ? entries.map((current) => current.id === existing.id ? entry : current)
    : [...entries, entry];
}

export function readEntries(raw: string): StepEntry[] {
  const parsed: unknown = JSON.parse(raw);
  if (!Array.isArray(parsed)) throw new Error("Invalid saved entries.");
  const ids = new Set<string>();
  const dates = new Set<string>();
  for (const entry of parsed) {
    if (
      !entry || typeof entry !== "object" ||
      typeof entry.id !== "string" || !entry.id ||
      !members.some((member) => member.id === entry.userId) ||
      typeof entry.date !== "string" || !isDateKey(entry.date) ||
      !Number.isSafeInteger(entry.steps) || entry.steps < 0 || entry.steps > 100000 ||
      ids.has(entry.id) || dates.has(`${entry.userId}:${entry.date}`)
    ) throw new Error("Invalid saved entries.");
    ids.add(entry.id);
    dates.add(`${entry.userId}:${entry.date}`);
  }
  return parsed;
}
export const biomes = ["meadow", "forest", "desert", "beach", "snow"] as const;
export type BiomeId = (typeof biomes)[number];
export type Member = { id: string; name: string; biome: BiomeId };
export type StepEntry = { id: string; userId: string; date: string; steps: number };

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

export function leaderboard(entries: StepEntry[], week: string, members: Member[]) {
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

export function validateEntry(input: { date: string; steps: number }, today = dateKey(new Date())): string | null {
  if (!isDateKey(input.date) || input.date > today) return "Choose a valid date that is not in the future.";
  if (!Number.isSafeInteger(input.steps) || input.steps < 0 || input.steps > 100000) {
    return "Enter a whole number of steps between 0 and 100,000.";
  }
  return null;
}
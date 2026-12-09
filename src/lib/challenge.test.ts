import { describe, expect, it } from "vitest";
import {
  dailyActivity,
  dateKey,
  isDateKey,
  leaderboard,
  shiftDate,
  validateEntry,
  weekStart,
  type Member,
  type StepEntry,
} from "./challenge";

describe("dateKey", () => {
  it("zero-pads month and day", () => {
    expect(dateKey(new Date(2025, 0, 5))).toBe("2025-01-05");
  });

  it("formats double-digit months and days", () => {
    expect(dateKey(new Date(2025, 11, 31))).toBe("2025-12-31");
  });
});

describe("isDateKey", () => {
  it.each(["2025-01-05", "2024-02-29", "2025-12-31"])("accepts %s", (value) => {
    expect(isDateKey(value)).toBe(true);
  });

  it.each(["2025-02-29", "2025-13-01", "2025-00-10", "2025-04-31", "2025-1-5", "25-01-05", "", "not-a-date"])(
    "rejects %j",
    (value) => {
      expect(isDateKey(value)).toBe(false);
    },
  );
});

describe("shiftDate", () => {
  it("shifts forward and backward", () => {
    expect(shiftDate("2025-03-10", 1)).toBe("2025-03-11");
    expect(shiftDate("2025-03-10", -10)).toBe("2025-02-28");
  });

  it("crosses month and year boundaries", () => {
    expect(shiftDate("2025-12-31", 1)).toBe("2026-01-01");
    expect(shiftDate("2025-01-01", -1)).toBe("2024-12-31");
  });

  it("handles leap years", () => {
    expect(shiftDate("2024-02-28", 1)).toBe("2024-02-29");
    expect(shiftDate("2025-02-28", 1)).toBe("2025-03-01");
  });

  it("returns the same date for 0", () => {
    expect(shiftDate("2025-06-15", 0)).toBe("2025-06-15");
  });
});

describe("weekStart", () => {
  it("returns Monday for any day in the week", () => {
    // 2025-03-10 is a Monday
    for (let i = 0; i < 7; i++) {
      expect(weekStart(shiftDate("2025-03-10", i))).toBe("2025-03-10");
    }
  });

  it("moves to the previous week on the next Monday", () => {
    expect(weekStart("2025-03-17")).toBe("2025-03-17");
  });

  it("crosses a year boundary", () => {
    // 2026-01-01 is a Thursday
    expect(weekStart("2026-01-01")).toBe("2025-12-29");
  });
});

describe("dailyActivity", () => {
  const entries: StepEntry[] = [
    { id: "1", userId: "a", date: "2025-03-10", steps: 5000 },
    { id: "2", userId: "a", date: "2025-03-12", steps: 0 },
    { id: "3", userId: "b", date: "2025-03-11", steps: 9000 },
  ];

  it("returns one row per day starting at start", () => {
    const result = dailyActivity(entries, "a", "2025-03-10", 4);
    expect(result.map((row) => row.date)).toEqual(["2025-03-10", "2025-03-11", "2025-03-12", "2025-03-13"]);
  });

  it("fills missing days with 0 steps and logged=false", () => {
    const result = dailyActivity(entries, "a", "2025-03-10", 3);
    expect(result[0]).toEqual({ date: "2025-03-10", steps: 5000, logged: true });
    expect(result[1]).toEqual({ date: "2025-03-11", steps: 0, logged: false });
  });

  it("treats a logged zero as logged", () => {
    expect(dailyActivity(entries, "a", "2025-03-12", 1)[0]).toEqual({ date: "2025-03-12", steps: 0, logged: true });
  });

  it("ignores other users' entries", () => {
    expect(dailyActivity(entries, "a", "2025-03-11", 1)[0].logged).toBe(false);
  });

  it("returns an empty list for 0 days", () => {
    expect(dailyActivity(entries, "a", "2025-03-10", 0)).toEqual([]);
  });
});

describe("leaderboard", () => {
  const members: Member[] = [
    { id: "a", name: "Ann", biome: "meadow" },
    { id: "b", name: "Bob", biome: "forest" },
    { id: "c", name: "Cy", biome: "snow" },
  ];
  const entry = (id: string, userId: string, date: string, steps: number): StepEntry => ({ id, userId, date, steps });

  it("sums steps within the Monday-Sunday week and sorts descending", () => {
    const entries = [
      entry("1", "a", "2025-03-10", 1000),
      entry("2", "a", "2025-03-16", 2000),
      entry("3", "b", "2025-03-12", 5000),
    ];
    const rows = leaderboard(entries, "2025-03-13", members);
    expect(rows.map((r) => [r.name, r.total, r.days, r.rank])).toEqual([
      ["Bob", 5000, 1, 1],
      ["Ann", 3000, 2, 2],
      ["Cy", 0, 0, 3],
    ]);
  });

  it("excludes entries outside the week", () => {
    const entries = [
      entry("1", "a", "2025-03-09", 9999),
      entry("2", "a", "2025-03-17", 9999),
      entry("3", "a", "2025-03-10", 1),
    ];
    const row = leaderboard(entries, "2025-03-10", members).find((r) => r.id === "a");
    expect(row?.total).toBe(1);
    expect(row?.days).toBe(1);
  });

  it("gives ties the same rank, ordered by name, and skips the next rank", () => {
    const entries = [
      entry("1", "a", "2025-03-10", 100),
      entry("2", "b", "2025-03-10", 100),
      entry("3", "c", "2025-03-10", 50),
    ];
    const rows = leaderboard(entries, "2025-03-10", members);
    expect(rows.map((r) => [r.name, r.rank])).toEqual([
      ["Ann", 1],
      ["Bob", 1],
      ["Cy", 3],
    ]);
  });

  it("includes members with no entries", () => {
    const rows = leaderboard([], "2025-03-10", members);
    expect(rows).toHaveLength(3);
    expect(rows.every((r) => r.total === 0 && r.rank === 1)).toBe(true);
  });

  it("returns an empty list with no members", () => {
    expect(leaderboard([], "2025-03-10", [])).toEqual([]);
  });

  it("does not mutate the input members", () => {
    const copy = structuredClone(members);
    leaderboard([], "2025-03-10", members);
    expect(members).toEqual(copy);
  });
});

describe("validateEntry", () => {
  const today = "2025-03-15";

  it("accepts valid entries including today and boundary step counts", () => {
    expect(validateEntry({ date: today, steps: 0 }, today)).toBeNull();
    expect(validateEntry({ date: "2025-03-01", steps: 100000 }, today)).toBeNull();
  });

  it("rejects future dates", () => {
    expect(validateEntry({ date: "2025-03-16", steps: 10 }, today)).toMatch(/date/i);
  });

  it("rejects malformed or impossible dates", () => {
    expect(validateEntry({ date: "2025-02-30", steps: 10 }, today)).toMatch(/date/i);
    expect(validateEntry({ date: "garbage", steps: 10 }, today)).toMatch(/date/i);
  });

  it.each([-1, 100001, 1.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1])("rejects steps=%s", (steps) => {
    expect(validateEntry({ date: today, steps }, today)).toMatch(/steps/i);
  });

  it("defaults 'today' to the current date", () => {
    expect(validateEntry({ date: dateKey(new Date()), steps: 1 })).toBeNull();
    expect(validateEntry({ date: shiftDate(dateKey(new Date()), 2), steps: 1 })).not.toBeNull();
  });
});

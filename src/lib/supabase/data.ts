import { biomes, type BiomeId, type Member, type StepEntry } from "../challenge";
import { supabase } from "./client";

const PAGE = 1000;

const toBiome = (value: string): BiomeId => biomes.find((biome) => biome === value) ?? "meadow";

export async function listMembers(): Promise<Member[]> {
  const { data, error } = await supabase.from("profiles").select("id, display_name, biome").order("display_name");
  if (error) throw new Error(error.message);
  return data.map((row) => ({ id: row.id, name: row.display_name, biome: toBiome(row.biome) }));
}

export async function setBiome(userId: string, biome: BiomeId): Promise<string | null> {
  const { error } = await supabase.from("profiles").update({ biome }).eq("id", userId);
  return error ? error.message : null;
}

// PostgREST caps each response, so read the table in pages.
export async function listEntries(): Promise<StepEntry[]> {
  const entries: StepEntry[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase
      .from("step_entries")
      .select("id, user_id, entry_date, steps")
      .order("entry_date")
      .order("id")
      .range(from, from + PAGE - 1);
    if (error) throw new Error(error.message);
    entries.push(...data.map((row) => ({ id: row.id, userId: row.user_id, date: row.entry_date, steps: row.steps })));
    if (data.length < PAGE) return entries;
  }
}

export async function upsertEntry(userId: string, date: string, steps: number): Promise<string | null> {
  const { error } = await supabase
    .from("step_entries")
    .upsert({ user_id: userId, entry_date: date, steps }, { onConflict: "user_id,entry_date" });
  return error ? error.message : null;
}

export async function getGoal(userId: string): Promise<number> {
  const { data, error } = await supabase.from("goals").select("daily_goal").eq("user_id", userId).maybeSingle();
  if (error) throw new Error(error.message);
  return data?.daily_goal ?? 8000;
}

export async function setGoal(userId: string, goal: number): Promise<string | null> {
  const { error } = await supabase.from("goals").upsert({ user_id: userId, daily_goal: goal }, { onConflict: "user_id" });
  return error ? error.message : null;
}

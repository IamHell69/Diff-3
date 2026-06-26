// Endless Shift server functions — persist best-run records on user_stats.

import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

interface BankInput {
  streak: number;
  xp: number;
}

export const bankEndlessRun = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: BankInput) => ({
    streak: Math.max(0, Math.floor(data?.streak ?? 0)),
    xp: Math.max(0, Math.floor(data?.xp ?? 0)),
  }))
  .handler(async ({ data, context }) => {
    const { data: row } = await context.supabase
      .from("user_stats")
      .select("endless_best_streak, endless_best_xp")
      .eq("user_id", context.userId)
      .maybeSingle();

    const nextStreak = Math.max(row?.endless_best_streak ?? 0, data.streak);
    const nextXp = Math.max(row?.endless_best_xp ?? 0, data.xp);

    // Upsert in case the stats row doesn't exist yet.
    const { error } = await context.supabase
      .from("user_stats")
      .upsert(
        {
          user_id: context.userId,
          endless_best_streak: nextStreak,
          endless_best_xp: nextXp,
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id" },
      );
    if (error) throw new Error(error.message);

    // Add the banked XP to the profile.
    if (data.xp > 0) {
      const { data: prof } = await context.supabase
        .from("profiles")
        .select("xp")
        .eq("id", context.userId)
        .maybeSingle();
      await context.supabase
        .from("profiles")
        .update({
          xp: (prof?.xp ?? 0) + data.xp,
          updated_at: new Date().toISOString(),
        })
        .eq("id", context.userId);
    }

    return { bestStreak: nextStreak, bestXp: nextXp };
  });

export const getEndlessBest = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data } = await context.supabase
      .from("user_stats")
      .select("endless_best_streak, endless_best_xp")
      .eq("user_id", context.userId)
      .maybeSingle();
    return {
      bestStreak: data?.endless_best_streak ?? 0,
      bestXp: data?.endless_best_xp ?? 0,
    };
  });

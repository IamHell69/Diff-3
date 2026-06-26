// Profile-side server functions for adaptive curriculum + tutorial.
import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

function serviceClient() {
  return createClient(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.SUPABASE_PUBLISHABLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
}

const YearInput = z.object({ year: z.number().int().min(1).max(5) });

export const setYearOfStudy = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => YearInput.parse(i))
  .handler(async ({ data, context }) => {
    const userId = (context as { userId: string }).userId;
    const sb = serviceClient();
    await sb.from("profiles").update({ year_of_study: data.year }).eq("id", userId);
    return { ok: true };
  });

export const markTutorialSeen = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const userId = (context as { userId: string }).userId;
    const sb = serviceClient();
    await sb.from("profiles").update({ tutorial_seen_at: new Date().toISOString() }).eq("id", userId);
    return { ok: true };
  });

// Aggregates the user's recent attempts to find weak specialties.
export const getMyWeakAreas = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const userId = (context as { userId: string }).userId;
    const sb = serviceClient();
    const { data } = await sb
      .from("case_attempts")
      .select("id, diagnosis_correct, accuracy_percent, score, diagnosis_submitted, completed_at, case_definitions(specialty)")
      .eq("user_id", userId)
      .eq("status", "completed")
      .order("completed_at", { ascending: false })
      .limit(50);

    const rows = (data ?? []) as unknown as Array<{
      id: string;
      diagnosis_correct: boolean | null;
      accuracy_percent: number | null;
      score: number | null;
      diagnosis_submitted: string | null;
      completed_at: string | null;
      case_definitions: { specialty: string | null } | { specialty: string | null }[] | null;
    }>;
    const by = new Map<string, { attempts: number; correct: number; avgAccuracy: number; recent: string[] }>();
    for (const r of rows) {
      const cd = Array.isArray(r.case_definitions) ? r.case_definitions[0] : r.case_definitions;
      const key = cd?.specialty ?? "general";
      const e = by.get(key) ?? { attempts: 0, correct: 0, avgAccuracy: 0, recent: [] };
      e.attempts += 1;
      if (r.diagnosis_correct) e.correct += 1;
      e.avgAccuracy += Number(r.accuracy_percent ?? 0);
      if (e.recent.length < 3 && r.diagnosis_submitted) e.recent.push(r.diagnosis_submitted);
      by.set(key, e);
    }
    const summary = Array.from(by.entries()).map(([specialty, v]) => ({
      specialty,
      attempts: v.attempts,
      correct: v.correct,
      accuracy: v.attempts ? Math.round(v.avgAccuracy / v.attempts) : 0,
      recent: v.recent,
    })).sort((a, b) => a.accuracy - b.accuracy);

    return {
      totalAttempts: rows.length,
      perSpecialty: summary,
      weakest: summary.slice(0, 3),
    };
  });

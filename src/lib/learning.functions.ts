// Wave A — Learning Layer server functions:
//   - getOrGenerateTeachingCard (mixed read/write; AI on miss)
//   - toggleBookmark, listBookmarks (auth)
//   - listStruggledCases (auth)

import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { generateText, Output } from "ai";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { resolveAiModel } from "./ai-provider.server";
import type { Database } from "@/integrations/supabase/types";

const MODES = ["ward", "ed", "night", "endless"] as const;
type Mode = (typeof MODES)[number];
const isMode = (x: unknown): x is Mode =>
  typeof x === "string" && (MODES as readonly string[]).includes(x);

function publicClient() {
  return createClient<Database>(process.env.SUPABASE_URL!, process.env.SUPABASE_PUBLISHABLE_KEY!, {
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
  });
}

// ---------- Teaching cards ----------

export interface TeachingCard {
  diagnosis: string;
  specialty: string | null;
  pathophysiology: string;
  red_flags: string[];
  guideline_reference: string | null;
  mnemonic: string | null;
}

const TeachingCardInput = z.object({
  mode: z.string(),
  case_slug: z.string(),
  diagnosis: z.string(),
  specialty: z.string().nullable().optional(),
  userGeminiKey: z.string().optional().nullable(),
});

const TeachingSchema = z.object({
  pathophysiology: z.string().min(40),
  red_flags: z.array(z.string()).min(3).max(3),
  guideline_reference: z.string(),
  mnemonic: z.string(),
});

export const getOrGenerateTeachingCard = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => TeachingCardInput.parse(input))
  .handler(async ({ data }): Promise<TeachingCard> => {
    if (!isMode(data.mode)) throw new Error("Invalid mode");
    const sb = publicClient();

    // 1) cache hit
    const { data: existing } = await sb
      .from("case_teaching_cards")
      .select("diagnosis, specialty, pathophysiology, red_flags, guideline_reference, mnemonic")
      .eq("mode", data.mode)
      .eq("case_slug", data.case_slug)
      .maybeSingle();
    if (existing) {
      return {
        diagnosis: existing.diagnosis,
        specialty: existing.specialty ?? null,
        pathophysiology: existing.pathophysiology,
        red_flags: (existing.red_flags as string[]) ?? [],
        guideline_reference: existing.guideline_reference ?? null,
        mnemonic: existing.mnemonic ?? null,
      };
    }

    // 2) generate via the user's Gemini key (BYOK only). Without a key the
    //    server signals the UI to render the locked state instead of caching
    //    a generic fallback.
    if (!data.userGeminiKey) {
      const err = new Error("ai_key_required") as Error & { code?: string };
      err.code = "ai_key_required";
      throw err;
    }
    const { model } = resolveAiModel({
      userKey: data.userGeminiKey,
      userModel: "gemini-2.5-flash",
    });

    const prompt = `You are a consultant physician writing a concise teaching card for a medical student.
Diagnosis: ${data.diagnosis}
Specialty: ${data.specialty ?? "General"}

Produce:
- pathophysiology: 3-5 sentences in plain clinical English explaining the underlying mechanism.
- red_flags: exactly 3 short bullet-style red flags or "must-not-miss" features at the bedside.
- guideline_reference: one citation (e.g. "NICE NG196 — Acute coronary syndromes (2020)" or "Surviving Sepsis 2021").
- mnemonic: a single well-known clinical mnemonic relevant to the diagnosis with a one-line expansion.`;

    const { output: parsed } = await generateText({
      model,
      output: Output.object({ schema: TeachingSchema }),
      prompt,
    });


    // 3) cache it
    await sb.from("case_teaching_cards").insert({
      mode: data.mode,
      case_slug: data.case_slug,
      diagnosis: data.diagnosis,
      specialty: data.specialty ?? null,
      pathophysiology: parsed.pathophysiology,
      red_flags: parsed.red_flags,
      guideline_reference: parsed.guideline_reference,
      mnemonic: parsed.mnemonic,
    });

    return {
      diagnosis: data.diagnosis,
      specialty: data.specialty ?? null,
      ...parsed,
    };
  });

// ---------- Bookmarks ----------

const BookmarkInput = z.object({
  mode: z.string(),
  case_slug: z.string(),
});

export const toggleBookmark = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => BookmarkInput.parse(input))
  .handler(async ({ data, context }): Promise<{ bookmarked: boolean }> => {
    if (!isMode(data.mode)) throw new Error("Invalid mode");
    const { data: existing } = await context.supabase
      .from("case_bookmarks")
      .select("id")
      .eq("user_id", context.userId)
      .eq("mode", data.mode)
      .eq("case_slug", data.case_slug)
      .maybeSingle();
    if (existing) {
      await context.supabase.from("case_bookmarks").delete().eq("id", existing.id);
      return { bookmarked: false };
    }
    await context.supabase.from("case_bookmarks").insert({
      user_id: context.userId,
      mode: data.mode,
      case_slug: data.case_slug,
    });
    return { bookmarked: true };
  });

export const isBookmarked = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => BookmarkInput.parse(input))
  .handler(async ({ data, context }): Promise<{ bookmarked: boolean }> => {
    if (!isMode(data.mode)) throw new Error("Invalid mode");
    const { data: row } = await context.supabase
      .from("case_bookmarks")
      .select("id")
      .eq("user_id", context.userId)
      .eq("mode", data.mode)
      .eq("case_slug", data.case_slug)
      .maybeSingle();
    return { bookmarked: !!row };
  });

// ---------- Struggled cases ----------

export interface StruggledCase {
  mode: Mode;
  case_slug: string;
  patient_name: string;
  diagnosis: string;
  score: number | null;
  correct: boolean | null;
  completed_at: string | null;
  specialty: string;
}

export const listStruggledCases = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<StruggledCase[]> => {
    const { data: attempts, error } = await context.supabase
      .from("case_attempts")
      .select("mode, case_id, score, diagnosis_correct, completed_at, diagnosis_submitted")
      .eq("user_id", context.userId)
      .eq("status", "completed")
      .order("completed_at", { ascending: false })
      .limit(50);
    if (error) throw new Error(error.message);

    type Row = {
      mode: string;
      case_id: string;
      score: number | null;
      diagnosis_correct: boolean | null;
      completed_at: string | null;
      diagnosis_submitted: string | null;
    };
    const struggled = (attempts ?? []).filter(
      (a: Row) => a.diagnosis_correct === false || (typeof a.score === "number" && a.score < 60),
    ) as Row[];
    if (!struggled.length) return [];

    // Dedup by (mode, case_id), keep most recent
    const seen = new Set<string>();
    const keep: Row[] = [];
    for (const r of struggled) {
      const k = `${r.mode}::${r.case_id}`;
      if (seen.has(k)) continue;
      seen.add(k);
      keep.push(r);
    }

    // Group case_ids by mode and resolve from the right mode table
    const byMode = new Map<Mode, string[]>();
    for (const r of keep) {
      if (!isMode(r.mode)) continue;
      const arr = byMode.get(r.mode) ?? [];
      arr.push(r.case_id);
      byMode.set(r.mode, arr);
    }

    const caseInfo = new Map<
      string,
      { slug: string; patient_name: string; correct_diagnosis: string; specialty: string }
    >();
    for (const [mode, ids] of byMode.entries()) {
      const { data: cases } = await context.supabase
        .from(`${mode}_cases`)
        .select("id, slug, patient_name, correct_diagnosis, specialty")
        .in("id", ids);
      for (const c of (cases ?? []) as Array<{
        id: string;
        slug: string;
        patient_name: string;
        correct_diagnosis: string;
        specialty: string;
      }>) {
        caseInfo.set(`${mode}::${c.id}`, {
          slug: c.slug,
          patient_name: c.patient_name,
          correct_diagnosis: c.correct_diagnosis,
          specialty: c.specialty,
        });
      }
    }

    const out: StruggledCase[] = [];
    for (const r of keep) {
      if (!isMode(r.mode)) continue;
      const info = caseInfo.get(`${r.mode}::${r.case_id}`);
      if (!info) continue;
      out.push({
        mode: r.mode,
        case_slug: info.slug,
        patient_name: info.patient_name,
        diagnosis: info.correct_diagnosis,
        score: r.score,
        correct: r.diagnosis_correct,
        completed_at: r.completed_at,
        specialty: info.specialty,
      });
    }
    return out.slice(0, 8);
  });

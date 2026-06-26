// Mode-aware server functions for case content. Each game mode has its own
// physical tables ({mode}_cases / _findings / _investigations / _dialogue).
// The mode parameter is required everywhere and selects the right table.

import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  normalizeVitals,
  type CaseAttemptRow,
  type CaseFinding,
  type CaseInvestigation,
  type CaseRow,
  type Difficulty,
  type ModeKey,
} from "./cases";

const MODES: ModeKey[] = ["ward", "ed", "night", "endless"];

function isMode(x: unknown): x is ModeKey {
  return typeof x === "string" && (MODES as string[]).includes(x);
}

function tables(mode: ModeKey) {
  return {
    cases: `${mode}_cases`,
    findings: `${mode}_findings`,
    investigations: `${mode}_investigations`,
    dialogue: `${mode}_dialogue`,
  };
}

const CASE_COLS =
  "id, slug, patient_name, age, sex, portrait_seed, chief_complaint, history_summary, risk_factors, comorbidities, baseline_vitals, difficulty, specialty, correct_treatments, red_herring_diagnoses, xp_reward, correct_diagnosis, teaching_points, featured";

function rowToCase(row: Record<string, unknown>): CaseRow {
  return {
    id: row.id as string,
    slug: row.slug as string,
    patient_name: row.patient_name as string,
    age: row.age as number,
    sex: row.sex as CaseRow["sex"],
    portrait_seed: row.portrait_seed as string,
    chief_complaint: row.chief_complaint as string,
    history_summary: row.history_summary as string,
    risk_factors: (row.risk_factors as string[]) ?? [],
    comorbidities: (row.comorbidities as string[]) ?? [],
    baseline_vitals: normalizeVitals(row.baseline_vitals),
    difficulty: row.difficulty as Difficulty,
    specialty: (row.specialty as string) ?? "General",
    correct_treatments: (row.correct_treatments as string[]) ?? [],
    red_herring_diagnoses: (row.red_herring_diagnoses as string[]) ?? [],
    xp_reward: (row.xp_reward as number) ?? 50,
    correct_diagnosis: (row.correct_diagnosis as string) ?? "",
    teaching_points: (row.teaching_points as string[]) ?? [],
    featured: (row.featured as boolean) ?? false,
  };
}

// ============================================================
// listCases — every case in a given mode
// ============================================================

interface ListCasesInput {
  mode: ModeKey;
  difficulty?: Difficulty;
}

export const listCases = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: ListCasesInput) => {
    if (!isMode(data.mode)) throw new Error("invalid mode");
    return data;
  })
  .handler(async ({ data, context }): Promise<CaseRow[]> => {
    const sb = context.supabase as unknown as { from: (t: string) => any };
    const t = tables(data.mode);
    let q = sb.from(t.cases).select(CASE_COLS).order("difficulty");
    if (data.difficulty) q = q.eq("difficulty", data.difficulty);
    const { data: rows, error } = await q;
    if (error) throw new Error(error.message);
    return (rows ?? []).map((r: Record<string, unknown>) => rowToCase(r));
  });

// ============================================================
// getCaseBySlug — full detail (case + findings + investigations + candidate dx list)
// ============================================================

interface GetCaseInput {
  mode: ModeKey;
  slug: string;
}

export interface CaseDetail {
  case: CaseRow;
  findings: CaseFinding[];
  investigations: CaseInvestigation[];
  candidates: string[];
}

export const getCaseBySlug = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: GetCaseInput) => {
    if (!isMode(data.mode)) throw new Error("invalid mode");
    return data;
  })
  .handler(async ({ data, context }): Promise<CaseDetail | null> => {
    const sb = context.supabase as unknown as { from: (t: string) => any };
    const t = tables(data.mode);
    const { data: caseRow, error } = await sb
      .from(t.cases)
      .select(CASE_COLS)
      .eq("slug", data.slug)
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!caseRow) return null;

    const c = rowToCase(caseRow as Record<string, unknown>);

    const [findRes, invRes, otherDxRes] = await Promise.all([
      sb.from(t.findings).select("*").eq("case_id", c.id).order("sort_order"),
      sb.from(t.investigations).select("*").eq("case_id", c.id).order("sort_order"),
      sb
        .from(t.cases)
        .select("correct_diagnosis")
        .eq("specialty", c.specialty)
        .neq("id", c.id)
        .limit(8),
    ]);
    if (findRes.error) throw new Error(findRes.error.message);
    if (invRes.error) throw new Error(invRes.error.message);

    const distractors = ((otherDxRes.data ?? []) as { correct_diagnosis: string }[])
      .map((d) => d.correct_diagnosis)
      .filter(Boolean);

    const pool = Array.from(
      new Set([c.correct_diagnosis, ...(c.red_herring_diagnoses ?? []), ...distractors]),
    )
      .filter(Boolean)
      .slice(0, 7);

    const seed = c.id.charCodeAt(0) + c.id.charCodeAt(1);
    const candidates = pool
      .map((name, i) => ({ name, k: (i * 9301 + seed * 49297) % 233280 }))
      .sort((a, b) => a.k - b.k)
      .map((x) => x.name);

    return {
      case: c,
      findings: (findRes.data ?? []) as unknown as CaseFinding[],
      investigations: (invRes.data ?? []) as unknown as CaseInvestigation[],
      candidates,
    };
  });

// ============================================================
// startAttempt
// ============================================================

interface StartAttemptInput {
  mode: ModeKey;
  caseId: string;
}

export const startAttempt = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: StartAttemptInput) => {
    if (!isMode(data.mode)) throw new Error("invalid mode");
    return data;
  })
  .handler(async ({ data, context }): Promise<{ attemptId: string }> => {
    const { data: row, error } = await context.supabase
      .from("case_attempts")
      .insert({
        user_id: context.userId,
        case_id: data.caseId,
        mode: data.mode,
        status: "in_progress",
      })
      .select("id")
      .single();
    if (error) throw new Error(error.message);
    return { attemptId: row.id };
  });

// ============================================================
// getMyAttempts / getMyStats
// ============================================================

export const getMyAttempts = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<CaseAttemptRow[]> => {
    const { data, error } = await context.supabase
      .from("case_attempts")
      .select("*")
      .eq("user_id", context.userId)
      .order("started_at", { ascending: false });
    if (error) throw new Error(error.message);
    return (data ?? []) as unknown as CaseAttemptRow[];
  });

export interface MyStatsSummary {
  cases_completed: number;
  cases_correct: number;
  accuracy_percent: number;
  current_streak: number;
  best_streak: number;
  by_specialty: Record<string, { completed: number; correct: number }>;
}

export const getMyStats = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<MyStatsSummary> => {
    const { data, error } = await context.supabase
      .from("case_attempts")
      .select("status, diagnosis_correct, completed_at")
      .eq("user_id", context.userId)
      .eq("status", "completed")
      .order("completed_at", { ascending: false });
    if (error) throw new Error(error.message);

    const rows = (data ?? []) as Array<{ diagnosis_correct: boolean | null }>;
    const cases_completed = rows.length;
    const cases_correct = rows.filter((r) => r.diagnosis_correct).length;

    let current_streak = 0;
    for (const r of rows) {
      if (r.diagnosis_correct) current_streak += 1;
      else break;
    }
    let best_streak = 0;
    let run = 0;
    for (const r of [...rows].reverse()) {
      if (r.diagnosis_correct) {
        run += 1;
        if (run > best_streak) best_streak = run;
      } else run = 0;
    }

    return {
      cases_completed,
      cases_correct,
      accuracy_percent:
        cases_completed > 0 ? Math.round((cases_correct / cases_completed) * 100) : 0,
      current_streak,
      best_streak,
      by_specialty: {},
    };
  });

// ============================================================
// Ward selection — three featured cases + random pool
// ============================================================

export interface WardSelection {
  featured: Array<{
    difficulty: "easy" | "moderate" | "hard";
    case: CaseRow;
    cleared: boolean;
  }>;
  randomPoolSize: number;
}

export const getWardSelection = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<WardSelection> => {
    const { data: rows, error } = await context.supabase
      .from("ward_cases")
      .select(CASE_COLS)
      .eq("featured", true);
    if (error) throw new Error(error.message);

    const cases = (rows ?? []).map((r) => rowToCase(r as Record<string, unknown>));
    const ids = cases.map((c) => c.id);

    let clearedIds = new Set<string>();
    if (ids.length > 0) {
      const { data: attempts } = await context.supabase
        .from("case_attempts")
        .select("case_id")
        .eq("user_id", context.userId)
        .eq("status", "completed")
        .eq("diagnosis_correct", true)
        .in("case_id", ids);
      clearedIds = new Set((attempts ?? []).map((a) => a.case_id as string));
    }

    const byDiff = new Map<string, CaseRow>();
    for (const c of cases) if (!byDiff.has(c.difficulty)) byDiff.set(c.difficulty, c);

    const featured = (["easy", "moderate", "hard"] as const)
      .map((d) => {
        const c = byDiff.get(d);
        if (!c) return null;
        return { difficulty: d, case: c, cleared: clearedIds.has(c.id) };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);

    const { count } = await context.supabase
      .from("ward_cases")
      .select("*", { count: "exact", head: true })
      .eq("featured", false);

    return { featured, randomPoolSize: count ?? 0 };
  });

export const pickRandomWardCase = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<{ slug: string } | null> => {
    const { data, error } = await context.supabase
      .from("ward_cases")
      .select("slug")
      .eq("featured", false);
    if (error) throw new Error(error.message);
    const pool = (data ?? []) as { slug: string }[];
    if (pool.length === 0) return null;
    return { slug: pool[Math.floor(Math.random() * pool.length)].slug };
  });

// ============================================================
// submitDiagnosis — final scoring + consultant feedback
// ============================================================

import { generateText } from "ai";
import { resolveAiModel } from "./ai-provider.server";

interface SubmitDiagnosisInput {
  mode: ModeKey;
  caseSlug: string;
  diagnosis: string;
  differential: string[];
  treatments: string[];
  investigations: string[];
  findings: string[];
  transcript: { role: "user" | "assistant"; content: string }[];
  userGeminiKey?: string | null;
}

export interface ConsultantSignout {
  attemptId: string;
  correct: boolean;
  score: number;
  xpAwarded: number;
  feedback: string;
  correctDiagnosis: string;
  teachingPoints: string[];
}

export const submitDiagnosis = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: SubmitDiagnosisInput) => {
    if (!isMode(data.mode)) throw new Error("invalid mode");
    return data;
  })
  .handler(async ({ data, context }): Promise<ConsultantSignout> => {
    const sb = context.supabase as unknown as { from: (t: string) => any };
    const t = tables(data.mode);
    const { data: caseRow, error: caseErr } = await sb
      .from(t.cases)
      .select(CASE_COLS)
      .eq("slug", data.caseSlug)
      .maybeSingle();
    if (caseErr || !caseRow) throw new Error(caseErr?.message ?? "Case not found");

    const c = rowToCase(caseRow as Record<string, unknown>);
    const correctDx = c.correct_diagnosis;
    const correct = data.diagnosis.trim().toLowerCase() === correctDx.toLowerCase();

    // Scoring
    let score = correct ? 60 : 0;
    const matchedTx = data.treatments.filter((tx) =>
      c.correct_treatments.some((ct) => ct.toLowerCase() === tx.toLowerCase()),
    ).length;
    if (c.correct_treatments.length > 0) {
      score += Math.round((matchedTx / c.correct_treatments.length) * 30);
    } else {
      score += 15;
    }
    if (data.investigations.length > 0) score += 5;
    if (data.findings.length > 0) score += 5;
    if (score > 100) score = 100;

    // Featured ward cases give XP only on the first successful clear.
    const isFeaturedWard = data.mode === "ward" && c.featured === true;
    let alreadyCleared = false;
    if (correct && isFeaturedWard) {
      const { data: prior } = await context.supabase
        .from("case_attempts")
        .select("id")
        .eq("user_id", context.userId)
        .eq("case_id", c.id)
        .eq("status", "completed")
        .eq("diagnosis_correct", true)
        .limit(1)
        .maybeSingle();
      alreadyCleared = !!prior;
    }
    const xpAwarded = correct
      ? alreadyCleared
        ? 0
        : Math.round((c.xp_reward ?? 50) * (score / 100))
      : 10;

    // Consultant feedback via the user's Gemini key (BYOK only).
    let feedback = "";
    if (data.userGeminiKey) {
      try {
        const { model } = resolveAiModel({
          userKey: data.userGeminiKey,
          userModel: "gemini-2.5-flash",
        });
        const { text } = await generateText({
          model,
          system: `You are a senior consultant physician giving a brief, warm but rigorous case sign-out to a junior doctor. 3–5 short paragraphs. Address them as "you". No headings, no markdown lists. Reference what they did well and where the reasoning slipped. Mention the actual diagnosis explicitly. Keep under 220 words.`,
          prompt: `CASE
Patient: ${c.patient_name}, ${c.age} ${c.sex}
Chief complaint: ${c.chief_complaint}
Correct diagnosis: ${correctDx}
Ideal treatments: ${c.correct_treatments.join(", ") || "supportive care"}

WHAT THE JUNIOR DID
Diagnosis submitted: ${data.diagnosis} (${correct ? "CORRECT" : "INCORRECT"})
Differential offered: ${data.differential.join(", ") || "none"}
Investigations ordered: ${data.investigations.join(", ") || "none"}
Exam findings checked: ${data.findings.join(", ") || "none"}
Treatments started: ${data.treatments.join(", ") || "none"}
Interview questions asked: ${data.transcript.filter((m) => m.role === "user").length}

Now give the sign-out.`,
        });
        feedback = text;
      } catch (err) {
        console.error("consultant feedback failed", err);
      }
    }
    if (!feedback) {
      // BYOK not set or AI failed — render a rule-based debrief so the UI
      // surfaces the "add your key" prompt instead of fake AI prose.
      feedback = data.userGeminiKey
        ? correct
          ? `Nice work. The diagnosis here was ${correctDx}, and you got there. ${c.teaching_points[0] ?? ""}`
          : `The actual diagnosis was ${correctDx}. Walk back through the history and vitals — what did you miss that pointed there?`
        : "__AI_LOCKED__";
    }


    // Find user's in-progress attempt or create one
    const { data: existing } = await context.supabase
      .from("case_attempts")
      .select("id")
      .eq("user_id", context.userId)
      .eq("case_id", c.id)
      .eq("status", "in_progress")
      .order("started_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    let attemptId = existing?.id as string | undefined;
    if (!attemptId) {
      const { data: created, error: insErr } = await context.supabase
        .from("case_attempts")
        .insert({
          user_id: context.userId,
          case_id: c.id,
          mode: data.mode,
          status: "in_progress",
        })
        .select("id")
        .single();
      if (insErr) throw new Error(insErr.message);
      attemptId = created.id;
    }

    const accuracy =
      c.correct_treatments.length > 0
        ? Math.round((matchedTx / c.correct_treatments.length) * 100)
        : correct
          ? 100
          : 0;

    const { error: rpcErr } = await context.supabase.rpc("complete_case_attempt", {
      _attempt_id: attemptId,
      _diagnosis: data.diagnosis,
      _correct: correct,
      _accuracy: accuracy,
      _xp: xpAwarded,
      _score: score,
      _feedback: feedback,
      _treatments: data.treatments,
      _investigations: data.investigations,
      _findings: data.findings,
      _differential: data.differential,
      _transcript: data.transcript as unknown as never,
      _specialty: c.specialty,
    });
    if (rpcErr) throw new Error(rpcErr.message);

    return {
      attemptId,
      correct,
      score,
      xpAwarded,
      feedback,
      correctDiagnosis: correctDx,
      teachingPoints: c.teaching_points ?? [],
    };
  });

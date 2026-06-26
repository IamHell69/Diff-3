// AI Clinical Simulator — server functions.
// Hybrid: the patient chat uses the user's BYOK Gemini key, but
// examinations / investigations / diagnosis are deterministic dropdowns
// matched against the hidden patient pool — no AI cost per click.

import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { generateText } from "ai";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { getProvider, type ProviderId } from "./ai-providers";
import { generateHiddenPatient, publicSummary } from "./ai-sim/patient-engine";
import { DISEASES } from "./ai-sim/disease-pool";
import {
  HiddenPatientZ,
  DifficultyZ,
  ManagementSubmissionZ,
} from "./ai-sim/schemas";
import { buildAttendingPrompt } from "./ai-sim/prompts";
import { INVESTIGATION_BY_SLUG } from "./investigations";

type JsonPrim = string | number | boolean | null;
type JsonValue = JsonPrim | JsonValue[] | { [k: string]: JsonValue };
export interface AiSimOrderRow {
  id: string;
  kind: string;
  label: string;
  ordered_at: string;
  available_at: string;
  result: JsonValue;
  resolved: boolean;
}

function serviceClient() {
  return createClient(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY ?? process.env.SUPABASE_PUBLISHABLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
}

// ---------- START ----------

const StartInput = z.object({
  difficulty: DifficultyZ,
  specialty: z.string().optional(),
  providerId: z.enum(["gemini", "openai", "anthropic", "openrouter", "local"]).optional(),
  userKey: z.string().min(10),
});

export const startAiSimSession = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => StartInput.parse(i))
  .handler(async ({ data, context }) => {
    const userId = (context as { userId: string }).userId;
    const hidden = generateHiddenPatient({
      difficulty: data.difficulty,
      specialty: data.specialty,
    });
    const sb = serviceClient();
    const { data: row, error } = await sb
      .from("ai_sim_sessions")
      .insert({
        user_id: userId,
        difficulty: data.difficulty,
        specialty: data.specialty ?? hidden.disease.specialty,
        hidden_patient: hidden,
      })
      .select("id, started_at")
      .single();
    if (error || !row) throw new Error(error?.message ?? "failed to create session");

    return {
      sessionId: row.id as string,
      startedAt: row.started_at as string,
      patient: publicSummary(hidden),
      difficulty: data.difficulty,
    };
  });

// ---------- LOAD SESSION ----------

const LoadInput = z.object({ sessionId: z.string().uuid() });

export const loadAiSimSession = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => LoadInput.parse(i))
  .handler(async ({ data, context }) => {
    const userId = (context as { userId: string }).userId;
    const sb = serviceClient();
    const { data: session } = await sb
      .from("ai_sim_sessions")
      .select("id, difficulty, specialty, hidden_patient, status, started_at, completed_at, debrief")
      .eq("id", data.sessionId)
      .eq("user_id", userId)
      .maybeSingle();
    if (!session) throw new Error("Session not found");

    const hidden = HiddenPatientZ.parse(session.hidden_patient);
    const [{ data: msgs }, { data: orders }] = await Promise.all([
      sb.from("ai_sim_messages").select("id, role, content, created_at")
        .eq("session_id", data.sessionId).order("created_at"),
      sb.from("ai_sim_orders").select("id, kind, label, ordered_at, available_at, result, resolved")
        .eq("session_id", data.sessionId).order("ordered_at"),
    ]);

    return {
      session: {
        id: session.id,
        difficulty: session.difficulty,
        specialty: session.specialty,
        status: session.status,
        startedAt: session.started_at,
        completedAt: session.completed_at,
        debrief: session.debrief,
      },
      patient: publicSummary(hidden),
      vitals: hidden.vitals,
      messages: msgs ?? [],
      orders: orders ?? [],
    };
  });

// ---------- PHYSICAL EXAMINATION (slug-based, free) ----------

const REGION_SYNONYMS: Record<string, string[]> = {
  general: ["general"],
  cvs: ["cardiovascular", "cvs", "cardiac", "heart"],
  resp: ["respiratory", "resp", "chest", "lungs"],
  gi: ["abdomen", "gi", "abdominal", "gastro"],
  neuro: ["neuro", "neurological", "cranial", "fundoscopy"],
};

// Heuristic: only reveal the hidden regional finding on the sub-exam whose
// technique + label actually probes that finding. Otherwise return a
// technique-specific normal so each row reads independently.
const TECHNIQUE_KEYWORDS: Record<string, RegExp> = {
  INSPECTION: /(appear|look|distress|cyanos|pallor|jaundice|rash|scar|deformit|swelling|diaphor|edema|clubb|pale|flush|sweat|JVP|raised)/i,
  PALPATION: /(tender|mass|guard|rigid|palpab|thrill|apex|hepatomeg|splenomeg|lymphaden|pulse|expansion|fremitus)/i,
  PERCUSSION: /(dull|resonan|tympan|hyperreson|shifting|stony)/i,
  AUSCULTATION: /(murmur|S1|S2|S3|S4|crackle|wheeze|rhonchi|rub|bruit|bowel sound|breath sound|gallop|click)/i,
};

function findExamFinding(
  hidden: z.infer<typeof HiddenPatientZ>,
  systemKey: string,
  technique: string,
  itemSlug: string,
  itemLabel: string,
): string | null {
  const synonyms = REGION_SYNONYMS[systemKey] ?? [systemKey];
  const candidates = hidden.exam.filter((e) =>
    synonyms.some((r) => e.region.toLowerCase().includes(r)),
  );
  if (candidates.length === 0) return null;
  const techRe = TECHNIQUE_KEYWORDS[technique];
  // Prefer a finding whose text matches the technique or the sub-item label/slug.
  const slugWords = `${itemSlug} ${itemLabel}`.toLowerCase().split(/[^a-z]+/).filter((w) => w.length > 3);
  const byLabel = candidates.find((c) => slugWords.some((w) => c.finding.toLowerCase().includes(w)));
  if (byLabel) return byLabel.finding;
  if (techRe) {
    const byTech = candidates.find((c) => techRe.test(c.finding));
    if (byTech) return byTech.finding;
  }
  return null;
}

const ExamSlugInput = z.object({
  sessionId: z.string().uuid(),
  systemKey: z.string().min(1),
  systemLabel: z.string().min(1),
  itemLabel: z.string().min(1),
  itemSlug: z.string().min(1),
  technique: z.string().min(1),
});

export const performExamSlug = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => ExamSlugInput.parse(i))
  .handler(async ({ data, context }) => {
    const userId = (context as { userId: string }).userId;
    const sb = serviceClient();
    const { data: session } = await sb
      .from("ai_sim_sessions")
      .select("hidden_patient")
      .eq("id", data.sessionId).eq("user_id", userId).maybeSingle();
    if (!session) throw new Error("Session not found");

    const hidden = HiddenPatientZ.parse(session.hidden_patient);
    const matched = findExamFinding(hidden, data.systemKey, data.technique, data.itemSlug, data.itemLabel);
    const techniqueNormal: Record<string, string> = {
      INSPECTION: "No abnormality on inspection.",
      PALPATION: "No tenderness, masses, or abnormal pulsations.",
      PERCUSSION: "Resonant note throughout; no shifting dullness.",
      AUSCULTATION: "Vesicular breath sounds / regular heart sounds; no added sounds.",
    };
    const finding = matched ?? techniqueNormal[data.technique] ?? "Unremarkable.";
    const abnormal = Boolean(matched);

    const now = new Date();
    await sb.from("ai_sim_orders").insert({
      session_id: data.sessionId,
      kind: "exam",
      label: `${data.systemLabel}: ${data.itemLabel}`,
      ordered_at: now.toISOString(),
      available_at: now.toISOString(),
      result: { slug: data.itemSlug, region: data.systemLabel, finding, abnormal },
      resolved: true,
    });

    return { finding, abnormal, region: data.systemLabel };
  });

// ---------- INVESTIGATIONS (slug-based, async) ----------

function pickInvestigationResult(
  hidden: z.infer<typeof HiddenPatientZ>,
  slug: string,
  catalogLabel: string,
): { result: string; flag: "low" | "high" | "critical" | "normal" } {
  // Try to match by testId / label against the hidden patient's pool.
  const needle = slug.toLowerCase();
  const labelNeedle = catalogLabel.toLowerCase();
  const hit = hidden.investigations.find((i) => {
    const id = i.testId.toLowerCase();
    const lbl = i.label.toLowerCase();
    return id.includes(needle) || needle.includes(id) ||
           lbl.includes(labelNeedle.split(" ")[0]) ||
           (needle === "ctbrain" && id.includes("ct_head")) ||
           (needle === "ctthorax" && id === "ctpa") ||
           (needle === "usgabd" && id.includes("us_abdo")) ||
           (needle === "rbs" && id === "glucose") ||
           (needle === "abg" && id === "vbg") ||
           (needle === "electrolytes" && id === "u&e") ||
           (needle === "rft" && id === "u&e") ||
           (needle === "coag" && id === "coag") ||
           (needle === "bloodculture" && id === "blood_culture");
  });
  if (hit) {
    return {
      result: `${hit.label}: ${hit.result}`,
      flag: (hit.flag ?? "high") as "low" | "high" | "critical" | "normal",
    };
  }
  return { result: `${catalogLabel}: within normal limits.`, flag: "normal" };
}

const InvSlugInput = z.object({
  sessionId: z.string().uuid(),
  slug: z.string().min(1),
});

export const orderInvestigationSlug = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => InvSlugInput.parse(i))
  .handler(async ({ data, context }) => {
    const userId = (context as { userId: string }).userId;
    const sb = serviceClient();
    const { data: session } = await sb
      .from("ai_sim_sessions")
      .select("hidden_patient")
      .eq("id", data.sessionId).eq("user_id", userId).maybeSingle();
    if (!session) throw new Error("Session not found");

    const inv = INVESTIGATION_BY_SLUG[data.slug];
    if (!inv) throw new Error("Unknown investigation");

    const hidden = HiddenPatientZ.parse(session.hidden_patient);
    const resolved = pickInvestigationResult(hidden, data.slug, inv.name);

    const now = new Date();
    const availableAt = new Date(now.getTime() + inv.estMinutes * 60_000);
    const { data: row } = await sb.from("ai_sim_orders").insert({
      session_id: data.sessionId,
      kind: "investigation",
      label: inv.name,
      ordered_at: now.toISOString(),
      available_at: availableAt.toISOString(),
      result: { pendingResult: resolved.result, pendingFlag: resolved.flag, slug: data.slug },
      resolved: false,
    }).select("id").single();

    return {
      orderId: row?.id,
      label: inv.name,
      availableAt: availableAt.toISOString(),
      turnaroundMinutes: inv.estMinutes,
    };
  });

const PollInput = z.object({ sessionId: z.string().uuid() });

export const pollAiSimOrders = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => PollInput.parse(i))
  .handler(async ({ data, context }) => {
    const userId = (context as { userId: string }).userId;
    const sb = serviceClient();
    const { data: session } = await sb
      .from("ai_sim_sessions")
      .select("id")
      .eq("id", data.sessionId).eq("user_id", userId).maybeSingle();
    if (!session) return { orders: [] as AiSimOrderRow[] };

    const now = new Date().toISOString();
    const { data: due } = await sb.from("ai_sim_orders")
      .select("id, result")
      .eq("session_id", data.sessionId)
      .eq("kind", "investigation")
      .eq("resolved", false)
      .lte("available_at", now);

    for (const row of due ?? []) {
      const pending = (row.result as Record<string, unknown> | null) ?? {};
      await sb.from("ai_sim_orders").update({
        result: {
          result: pending.pendingResult ?? "Result available.",
          flag: pending.pendingFlag ?? "normal",
          slug: pending.slug,
        },
        resolved: true,
      }).eq("id", row.id);
    }

    const { data: orders } = await sb.from("ai_sim_orders")
      .select("id, kind, label, ordered_at, available_at, result, resolved")
      .eq("session_id", data.sessionId)
      .order("ordered_at");

    return { orders: (orders ?? []) as AiSimOrderRow[] };
  });

// ---------- MANAGEMENT SUBMISSION + AI ATTENDING DEBRIEF ----------

const SubmitInput = z.object({
  sessionId: z.string().uuid(),
  submission: ManagementSubmissionZ,
  userKey: z.string().min(10),
  providerId: z.enum(["gemini", "openai", "anthropic", "openrouter", "local"]).optional(),
});

export const submitAiSimManagement = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => SubmitInput.parse(i))
  .handler(async ({ data, context }) => {
    const userId = (context as { userId: string }).userId;
    const sb = serviceClient();
    const { data: session } = await sb
      .from("ai_sim_sessions")
      .select("hidden_patient")
      .eq("id", data.sessionId).eq("user_id", userId).maybeSingle();
    if (!session) throw new Error("Session not found");

    const hidden = HiddenPatientZ.parse(session.hidden_patient);

    const [{ data: msgs }, { data: orders }] = await Promise.all([
      sb.from("ai_sim_messages").select("role, content").eq("session_id", data.sessionId).order("created_at"),
      sb.from("ai_sim_orders").select("kind, label, result").eq("session_id", data.sessionId).order("ordered_at"),
    ]);

    const transcript = (msgs ?? [])
      .map((m) => `${m.role === "user" ? "DOCTOR" : "PATIENT"}: ${m.content}`).join("\n");
    const orderText = (orders ?? []).map((o) => {
      const r = (o.result as Record<string, unknown>) ?? {};
      return `[${o.kind}] ${o.label} → ${JSON.stringify(r)}`;
    }).join("\n");
    const mgmt = `Differentials: ${data.submission.differentials.join("; ")}
Working diagnosis: ${data.submission.working_diagnosis}
Plan: ${data.submission.management_plan}
Disposition: ${data.submission.disposition}`;

    const { model } = getProvider({
      providerId: (data.providerId ?? "gemini") as ProviderId,
      userKey: data.userKey,
    });
    const { text } = await generateText({
      model,
      prompt: buildAttendingPrompt(hidden, transcript, orderText, mgmt),
    });

    const debrief = {
      hidden_diagnosis: hidden.hidden_diagnosis,
      working_diagnosis: data.submission.working_diagnosis,
      correct: data.submission.working_diagnosis.toLowerCase().includes(hidden.hidden_diagnosis.toLowerCase()) ||
               hidden.hidden_diagnosis.toLowerCase().includes(data.submission.working_diagnosis.toLowerCase()),
      narrative: text,
      submission: data.submission,
      generated_at: new Date().toISOString(),
    };

    await sb.from("ai_sim_sessions").update({
      status: "completed",
      completed_at: new Date().toISOString(),
      debrief,
    }).eq("id", data.sessionId);

    return debrief;
  });

// ---------- DIAGNOSIS OPTIONS (for the dropdown) ----------

export const DIAGNOSIS_OPTIONS = [
  ...DISEASES.map((d) => d.label),
  "Unstable angina",
  "Acute heart failure",
  "Hypertensive emergency",
  "Atrial fibrillation",
  "Pericarditis",
  "Aortic dissection",
  "Acute exacerbation of COPD",
  "Acute severe asthma",
  "Tension pneumothorax",
  "Acute kidney injury",
  "Pyelonephritis",
  "Urinary tract infection",
  "Acute pancreatitis",
  "Cholecystitis",
  "Bowel obstruction",
  "Perforated peptic ulcer",
  "Upper GI bleed",
  "Lower GI bleed",
  "Meningitis",
  "Encephalitis",
  "Ischaemic stroke",
  "Haemorrhagic stroke",
  "Seizure / status epilepticus",
  "Sepsis of unknown source",
  "Anaphylaxis",
  "Hypoglycaemia",
  "Hyperosmolar hyperglycaemic state",
  "Thyroid storm",
  "Adrenal crisis",
  "Other / undifferentiated",
].sort();

export const listMyAiSimSessions = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const userId = (context as { userId: string }).userId;
    const sb = serviceClient();
    const { data } = await sb.from("ai_sim_sessions")
      .select("id, difficulty, specialty, status, started_at, completed_at")
      .eq("user_id", userId)
      .order("started_at", { ascending: false })
      .limit(20);
    return data ?? [];
  });

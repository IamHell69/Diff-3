// Emergency Department shift — client-side simulation helpers.

import type { CaseRow, Vitals } from "./cases";

export type Acuity = "stable" | "worsening" | "critical";

export interface EDPatient {
  caseSlug: string;
  caseId: string;
  patientName: string;
  age: number;
  sex: "M" | "F" | "X";
  portraitSeed: string;
  chiefComplaint: string;
  baselineVitals: Vitals;
  /** seconds since the patient arrived in your ED */
  arrivedAtMs: number;
  /** how many seconds until they reach the next acuity tier */
  worseningAt: number; // seconds
  criticalAt: number; // seconds
  status: "waiting" | "in_treatment" | "dispositioned" | "deferred";
  correct?: boolean | null;
  score?: number | null;
  xpAwarded?: number | null;
  /** Set when player defers to a colleague — stores SBAR snapshot. */
  handoverNote?: string | null;
}

export function deferEDPatient(slug: string, handoverNote?: string) {
  const s = loadShift();
  if (!s) return;
  const next: EDShift = {
    ...s,
    patients: s.patients.map((p) =>
      p.caseSlug === slug
        ? { ...p, status: "deferred", handoverNote: handoverNote ?? null }
        : p,
    ),
  };
  saveShift(next);
}

export interface EDShift {
  startedAtMs: number;
  durationMs: number; // shift ends after this
  patients: EDPatient[];
  finished: boolean;
}

export function acuityFor(p: EDPatient, nowMs: number): Acuity {
  if (p.status === "dispositioned") return "stable";
  const elapsed = (nowMs - p.arrivedAtMs) / 1000;
  if (elapsed >= p.criticalAt) return "critical";
  if (elapsed >= p.worseningAt) return "worsening";
  return "stable";
}

export function deterioratedVitals(p: EDPatient, nowMs: number): Vitals {
  const tier = acuityFor(p, nowMs);
  const v = { ...p.baselineVitals };
  if (tier === "worsening") {
    v.hr = Math.min(180, v.hr + 14);
    v.bp_sys = Math.max(80, v.bp_sys - 10);
    v.spo2 = Math.max(85, v.spo2 - 3);
    v.rr = Math.min(40, v.rr + 4);
  } else if (tier === "critical") {
    v.hr = Math.min(200, v.hr + 32);
    v.bp_sys = Math.max(60, v.bp_sys - 25);
    v.spo2 = Math.max(75, v.spo2 - 8);
    v.rr = Math.min(48, v.rr + 10);
  }
  return v;
}

/** Build a fresh shift from a list of ED-eligible cases. Dedupes by diagnosis so no shift has the same disease twice. */
export function buildShift(cases: CaseRow[], count = 3): EDShift {
  const shuffled = [...cases].sort(() => Math.random() - 0.5);
  const seenDx = new Set<string>();
  const picks: CaseRow[] = [];
  for (const c of shuffled) {
    const key = (c.correct_diagnosis || c.slug).toLowerCase();
    if (seenDx.has(key)) continue;
    seenDx.add(key);
    picks.push(c);
    if (picks.length >= count) break;
  }
  while (picks.length < count && shuffled.length > 0) picks.push(shuffled[picks.length % shuffled.length]);
  const now = Date.now();
  return {
    startedAtMs: now,
    durationMs: 12 * 60 * 1000, // 12 minute shift
    finished: false,
    patients: picks.map((c, i) => ({
      caseSlug: c.slug,
      caseId: c.id,
      patientName: c.patient_name,
      age: c.age,
      sex: c.sex,
      portraitSeed: c.portrait_seed,
      chiefComplaint: c.chief_complaint,
      baselineVitals: c.baseline_vitals,
      arrivedAtMs: now + i * 5_000, // stagger arrivals 5s apart
      worseningAt: 90 + Math.round(Math.random() * 45), // 90-135s
      criticalAt: 240 + Math.round(Math.random() * 60), // 240-300s
      status: "waiting",
    })),
  };
}

const STORAGE_KEY = "differential.ed.shift.v1";

export function loadShift(): EDShift | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const s = JSON.parse(raw) as EDShift;
    // Discard shifts from the pre-segregated schema (slugs must be ed-*).
    if (s.patients.some((p) => !p.caseSlug.startsWith("ed-"))) {
      window.localStorage.removeItem(STORAGE_KEY);
      return null;
    }
    return s;
  } catch {
    return null;
  }
}

export function saveShift(shift: EDShift | null) {
  if (typeof window === "undefined") return;
  if (!shift) window.localStorage.removeItem(STORAGE_KEY);
  else window.localStorage.setItem(STORAGE_KEY, JSON.stringify(shift));
}

export function acuityColor(a: Acuity) {
  if (a === "critical") return "text-rose-500";
  if (a === "worsening") return "text-amber-500";
  return "text-emerald-500";
}

export function acuityLabel(a: Acuity) {
  if (a === "critical") return "CRITICAL";
  if (a === "worsening") return "WORSENING";
  return "STABLE";
}

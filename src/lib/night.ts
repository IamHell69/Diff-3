// Night Shift — client-side shift simulation. Same shape as ED but tuned for
// uncertainty rather than acuity spikes. Adds: longer lab turnarounds,
// on-call referral windows, ward-call interrupts, and a fatigue meter.

import type { CaseRow, Vitals } from "./cases";

export interface NightPatient {
  caseSlug: string;
  caseId: string;
  patientName: string;
  age: number;
  sex: "M" | "F" | "X";
  portraitSeed: string;
  chiefComplaint: string;
  baselineVitals: Vitals;
  arrivedAtMs: number;
  status: "waiting" | "in_treatment" | "dispositioned" | "deferred";
  correct?: boolean | null;
  score?: number | null;
  xpAwarded?: number | null;
  handoverNote?: string | null;
}

export function deferNightPatient(slug: string, handoverNote?: string) {
  const s = loadNightShift();
  if (!s) return;
  const next: NightShift = {
    ...s,
    patients: s.patients.map((p) =>
      p.caseSlug === slug
        ? { ...p, status: "deferred", handoverNote: handoverNote ?? null }
        : p,
    ),
  };
  saveNightShift(next);
}

export type WardCall = {
  id: string;
  atMs: number;
  message: string;
  acknowledged: boolean;
};

export interface NightShift {
  startedAtMs: number;
  durationMs: number;
  patients: NightPatient[];
  finished: boolean;
  /** 0–100. Rises with time and each ward-call interrupt. */
  fatigue: number;
  wardCalls: WardCall[];
  /** Multiplier applied to investigation turnaround times. */
  labDelayMultiplier: number;
}

const WARD_CALL_MESSAGES = [
  "Bay 4 — patient desaturating to 88%. Nurse paging you.",
  "Family at the front desk asking for an update on Bed 2.",
  "Pharmacy on the line — clarify the warfarin dose.",
  "Bay 1 confused and trying to pull their cannula out.",
  "Ward sister: bed 6's NEWS just jumped to 7.",
  "Switchboard: GP referral on the red phone.",
];

const STORAGE_KEY = "differential.night.shift.v1";

export function buildNightShift(cases: CaseRow[], count = 3): NightShift {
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
  // One ward call between minute 2 and minute 8.
  const callAt = now + (120 + Math.floor(Math.random() * 360)) * 1000;
  return {
    startedAtMs: now,
    durationMs: 15 * 60 * 1000,
    finished: false,
    fatigue: 10,
    labDelayMultiplier: 2.5,
    wardCalls: [
      {
        id: crypto.randomUUID(),
        atMs: callAt,
        message:
          WARD_CALL_MESSAGES[Math.floor(Math.random() * WARD_CALL_MESSAGES.length)],
        acknowledged: false,
      },
    ],
    patients: picks.map((c, i) => ({
      caseSlug: c.slug,
      caseId: c.id,
      patientName: c.patient_name,
      age: c.age,
      sex: c.sex,
      portraitSeed: c.portrait_seed,
      chiefComplaint: c.chief_complaint,
      baselineVitals: c.baseline_vitals,
      arrivedAtMs: now + i * 8_000,
      status: "waiting",
    })),
  };
}

export function fatigueFor(shift: NightShift, nowMs: number): number {
  const elapsedMin = Math.max(0, (nowMs - shift.startedAtMs) / 60_000);
  // Base climb: ~3 fatigue per minute, plus +12 for every acknowledged call.
  const calls = shift.wardCalls.filter((c) => c.acknowledged).length;
  return Math.min(100, Math.round(shift.fatigue + elapsedMin * 3 + calls * 12));
}

export function loadNightShift(): NightShift | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const s = JSON.parse(raw) as NightShift;
    if (s.patients.some((p) => !p.caseSlug.startsWith("night-"))) {
      window.localStorage.removeItem(STORAGE_KEY);
      return null;
    }
    return s;
  } catch {
    return null;
  }
}

export function saveNightShift(s: NightShift | null) {
  if (typeof window === "undefined") return;
  if (!s) window.localStorage.removeItem(STORAGE_KEY);
  else window.localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
}

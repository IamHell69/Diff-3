// Endless Shift — survival run. Streak of correct diagnoses; one miss ends
// the run and forfeits the unbanked XP pot. Voluntary clock-out banks
// everything earned so far.

import type { CaseRow } from "./cases";

export interface EndlessPatient {
  caseSlug: string;
  caseId: string;
  patientName: string;
  age: number;
  sex: "M" | "F" | "X";
  portraitSeed: string;
  chiefComplaint: string;
  difficulty: CaseRow["difficulty"];
  status: "in_treatment" | "dispositioned";
  correct?: boolean | null;
  score?: number | null;
  xpAwarded?: number | null;
}

export interface EndlessRun {
  startedAtMs: number;
  streak: number;
  bestStreak: number;
  potXp: number;
  totalSeen: number;
  current: EndlessPatient | null;
  finished: boolean;
  banked: boolean;
}

const STORAGE_KEY = "differential.endless.run.v1";

export function emptyRun(): EndlessRun {
  return {
    startedAtMs: Date.now(),
    streak: 0,
    bestStreak: 0,
    potXp: 0,
    totalSeen: 0,
    current: null,
    finished: false,
    banked: false,
  };
}

export function loadRun(): EndlessRun | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const r = JSON.parse(raw) as EndlessRun;
    // Discard runs from the pre-segregated schema (slugs must be endless-*).
    if (r.current && !r.current.caseSlug.startsWith("endless-")) {
      window.localStorage.removeItem(STORAGE_KEY);
      return null;
    }
    return r;
  } catch {
    return null;
  }
}

export function saveRun(r: EndlessRun | null) {
  if (typeof window === "undefined") return;
  if (!r) window.localStorage.removeItem(STORAGE_KEY);
  else window.localStorage.setItem(STORAGE_KEY, JSON.stringify(r));
}

export function attachPatient(run: EndlessRun, c: CaseRow): EndlessRun {
  return {
    ...run,
    current: {
      caseSlug: c.slug,
      caseId: c.id,
      patientName: c.patient_name,
      age: c.age,
      sex: c.sex,
      portraitSeed: c.portrait_seed,
      chiefComplaint: c.chief_complaint,
      difficulty: c.difficulty,
      status: "in_treatment",
    },
  };
}

/**
 * After every 3 patients, bias the random pool toward harder cases.
 * Returns a filtered + weighted pool. Always returns a non-empty array as long
 * as the source pool is non-empty.
 */
export function rampPool(pool: CaseRow[], totalSeen: number): CaseRow[] {
  if (pool.length === 0) return pool;
  const tier = Math.floor(totalSeen / 3);
  if (tier <= 0) return pool;
  // Tier 1+: drop easy. Tier 2+: drop moderate. Tier 3+: hard/expert only.
  let filtered = pool;
  if (tier === 1) filtered = pool.filter((c) => c.difficulty !== "easy");
  else if (tier === 2)
    filtered = pool.filter((c) => c.difficulty === "hard" || c.difficulty === "expert");
  else filtered = pool.filter((c) => c.difficulty === "hard" || c.difficulty === "expert");
  return filtered.length > 0 ? filtered : pool;
}

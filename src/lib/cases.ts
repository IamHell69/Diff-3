// Domain types and helpers for clinical cases.

export type Difficulty = "easy" | "moderate" | "hard" | "expert";

export type Specialty =
  | "cardiology"
  | "respiratory"
  | "gastrointestinal"
  | "neurology"
  | "endocrinology"
  | "general"
  | "emergency";

// Short mode key used in URLs and table prefixes.
export type ModeKey = "ward" | "ed" | "night" | "endless";

export const MODE_LABELS: Record<ModeKey, string> = {
  ward: "Student Ward",
  ed: "Emergency Department",
  night: "Night Shift",
  endless: "Endless Shift",
};

export interface Vitals {
  temp_c: number;
  hr: number;
  bp_sys: number;
  bp_dia: number;
  spo2: number;
  rr: number;
}

/** The mode-specific case tables store vitals with short keys (sbp/dbp/temp).
 * Normalize either shape into our canonical Vitals. */
export function normalizeVitals(raw: unknown): Vitals {
  const v = (raw ?? {}) as Record<string, number>;
  return {
    temp_c: Number(v.temp_c ?? v.temp ?? 37),
    hr: Number(v.hr ?? 80),
    bp_sys: Number(v.bp_sys ?? v.sbp ?? 120),
    bp_dia: Number(v.bp_dia ?? v.dbp ?? 75),
    spo2: Number(v.spo2 ?? 98),
    rr: Number(v.rr ?? 16),
  };
}

export interface CaseRow {
  id: string;
  slug: string;
  patient_name: string;
  age: number;
  sex: "M" | "F" | "X";
  portrait_seed: string;
  chief_complaint: string;
  history_summary: string;
  risk_factors: string[];
  comorbidities: string[];
  baseline_vitals: Vitals;
  difficulty: Difficulty;
  specialty: string;
  correct_treatments: string[];
  red_herring_diagnoses: string[];
  xp_reward: number;
  correct_diagnosis: string;
  teaching_points: string[];
  featured?: boolean;
}

export interface CaseFinding {
  id: string;
  case_id: string;
  region: string;
  finding: string;
  abnormal: boolean;
  sort_order: number;
}

export interface CaseInvestigation {
  id: string;
  case_id: string;
  category: string;
  name: string;
  result: string;
  abnormal: boolean;
  relevance: string;
  turnaround_seconds: number;
  sort_order: number;
}

export interface CaseAttemptRow {
  id: string;
  user_id: string;
  case_id: string;
  status: "in_progress" | "completed" | "abandoned";
  diagnosis_submitted: string | null;
  diagnosis_correct: boolean | null;
  accuracy_percent: number | null;
  xp_awarded: number;
  treatments_given: string[];
  investigations_ordered: string[];
  started_at: string;
  completed_at: string | null;
}

export const SPECIALTY_LABELS: Record<string, string> = {
  cardiology: "Cardiology",
  respiratory: "Respiratory",
  gastrointestinal: "Gastrointestinal",
  neurology: "Neurology",
  endocrinology: "Endocrinology",
  general: "General Medicine",
  emergency: "Emergency",
};

export function displaySpecialty(s: string | undefined | null): string {
  if (!s) return "General";
  const key = s.toLowerCase();
  if (SPECIALTY_LABELS[key]) return SPECIALTY_LABELS[key];
  return s;
}

export const DIFFICULTY_LABELS: Record<Difficulty, string> = {
  easy: "Easy",
  moderate: "Moderate",
  hard: "Hard",
  expert: "Expert",
};

export const DIFFICULTY_COLORS: Record<Difficulty, string> = {
  easy: "text-emerald-600 dark:text-emerald-400",
  moderate: "text-amber-600 dark:text-amber-400",
  hard: "text-orange-600 dark:text-orange-400",
  expert: "text-rose-600 dark:text-rose-400",
};

export function xpFor(difficulty: Difficulty): number {
  switch (difficulty) {
    case "easy": return 50;
    case "moderate": return 75;
    case "hard": return 100;
    case "expert": return 130;
  }
}

// Color-coded thresholds for vitals tiles.
export type VitalTone = "ok" | "warn" | "crit";

export function toneFor(key: keyof Vitals, value: number): VitalTone {
  switch (key) {
    case "hr":
      if (value < 50 || value > 130) return "crit";
      if (value < 60 || value > 100) return "warn";
      return "ok";
    case "bp_sys":
      if (value < 90 || value > 180) return "crit";
      if (value < 100 || value > 160) return "warn";
      return "ok";
    case "bp_dia":
      if (value < 50 || value > 110) return "crit";
      if (value < 60 || value > 100) return "warn";
      return "ok";
    case "spo2":
      if (value < 90) return "crit";
      if (value < 94) return "warn";
      return "ok";
    case "rr":
      if (value < 8 || value > 28) return "crit";
      if (value < 12 || value > 22) return "warn";
      return "ok";
    case "temp_c":
      if (value < 35 || value > 39.5) return "crit";
      if (value < 36 || value > 38) return "warn";
      return "ok";
  }
}

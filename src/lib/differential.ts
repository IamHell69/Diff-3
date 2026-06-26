// Shared domain constants for Differential.

export type PlayerRank =
  | "medical_student"
  | "intern"
  | "junior_resident"
  | "senior_resident"
  | "consultant";

export type GameMode =
  | "student_ward"
  | "emergency_department"
  | "night_shift"
  | "endless_shift";

export const RANK_LABELS: Record<PlayerRank, string> = {
  medical_student: "Medical Student",
  intern: "Intern",
  junior_resident: "Junior Resident",
  senior_resident: "Senior Resident",
  consultant: "Consultant",
};

export const RANK_ORDER: PlayerRank[] = [
  "medical_student",
  "intern",
  "junior_resident",
  "senior_resident",
  "consultant",
];

// XP required to reach each rank (cumulative).
export const RANK_XP: Record<PlayerRank, number> = {
  medical_student: 0,
  intern: 500,
  junior_resident: 1500,
  senior_resident: 4000,
  consultant: 10000,
};

export function nextRank(rank: PlayerRank): PlayerRank | null {
  const i = RANK_ORDER.indexOf(rank);
  return i >= 0 && i < RANK_ORDER.length - 1 ? RANK_ORDER[i + 1] : null;
}

export function rankProgress(rank: PlayerRank, xp: number) {
  const next = nextRank(rank);
  const floor = RANK_XP[rank];
  if (!next) return { current: xp - floor, needed: 0, percent: 100, next: null };
  const span = RANK_XP[next] - floor;
  const into = Math.max(0, xp - floor);
  return {
    current: into,
    needed: span,
    percent: Math.min(100, Math.round((into / span) * 100)),
    next,
  };
}

export interface DepartmentMeta {
  mode: GameMode;
  name: string;
  tagline: string;
  description: string;
  requiredRank: PlayerRank;
  icon: "stethoscope" | "siren" | "moon" | "infinity";
}

export const DEPARTMENTS: DepartmentMeta[] = [
  {
    mode: "student_ward",
    name: "Student Ward",
    tagline: "Learn the loop.",
    description:
      "One stable patient at a time. No time pressure. Master history, examination, and diagnosis.",
    requiredRank: "medical_student",
    icon: "stethoscope",
  },
  {
    mode: "emergency_department",
    name: "Emergency Department",
    tagline: "Reason under pressure.",
    description:
      "Multiple patients, deterioration, triage. Clinical reasoning when seconds matter.",
    requiredRank: "intern",
    icon: "siren",
  },
  {
    mode: "night_shift",
    name: "Night Shift",
    tagline: "Decide with uncertainty.",
    description:
      "Reduced resources, equipment delays, unexpected complications. The hospital after dark.",
    requiredRank: "junior_resident",
    icon: "moon",
  },
  {
    mode: "endless_shift",
    name: "Endless Shift",
    tagline: "Survive the streak.",
    description:
      "Continuous patient flow with scaling difficulty. Chase high scores and streaks.",
    requiredRank: "senior_resident",
    icon: "infinity",
  },
];

export function isModeUnlocked(unlocked: GameMode[], mode: GameMode): boolean {
  return unlocked.includes(mode);
}

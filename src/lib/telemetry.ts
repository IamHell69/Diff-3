// Telemetry engine: patient state machine + vitals deltas + rhythm picker.

import type { Vitals } from "./cases";

export type Stage = "stable" | "worsening" | "critical" | "unstable" | "deceased";

export const STAGES: Stage[] = ["stable", "worsening", "critical", "unstable", "deceased"];

export const STAGE_LABEL: Record<Stage, string> = {
  stable: "Stable",
  worsening: "Worsening",
  critical: "Critical",
  unstable: "Unstable",
  deceased: "Deceased",
};

export const STAGE_TONE: Record<Stage, string> = {
  stable: "text-emerald-400",
  worsening: "text-amber-400",
  critical: "text-orange-400",
  unstable: "text-rose-400",
  deceased: "text-rose-600",
};

export const STAGE_NARRATIVE: Record<Stage, string> = {
  stable: "Baseline physiology preserved. Undergoing diagnostics.",
  worsening: "Compensation early-failing. Subtle drift in vitals.",
  critical: "Severe compensatory strain. Patient increasingly lethargic.",
  unstable: "Imminent shock — multi-system derangement.",
  deceased: "Cardiopulmonary arrest. No spontaneous output.",
};

export interface Progression {
  stableMin: number;
  worseningMin: number;
  criticalMin: number;
  unstableMin: number;
  deceasedMin: number;
}

const DEFAULT_BY_DIFFICULTY: Record<string, Progression> = {
  easy: { stableMin: 0, worseningMin: 25, criticalMin: 55, unstableMin: 90, deceasedMin: 130 },
  moderate: { stableMin: 0, worseningMin: 18, criticalMin: 40, unstableMin: 65, deceasedMin: 95 },
  hard: { stableMin: 0, worseningMin: 12, criticalMin: 28, unstableMin: 48, deceasedMin: 70 },
  expert: { stableMin: 0, worseningMin: 8, criticalMin: 20, unstableMin: 35, deceasedMin: 50 },
};

export function progressionFor(
  raw: unknown,
  difficulty: string,
): Progression {
  if (raw && typeof raw === "object") {
    const r = raw as Partial<Progression>;
    if (typeof r.deceasedMin === "number") {
      return {
        stableMin: r.stableMin ?? 0,
        worseningMin: r.worseningMin ?? 20,
        criticalMin: r.criticalMin ?? 45,
        unstableMin: r.unstableMin ?? 70,
        deceasedMin: r.deceasedMin ?? 100,
      };
    }
  }
  return DEFAULT_BY_DIFFICULTY[difficulty] ?? DEFAULT_BY_DIFFICULTY.moderate;
}

export function stageFor(elapsedMin: number, p: Progression): Stage {
  if (elapsedMin >= p.deceasedMin) return "deceased";
  if (elapsedMin >= p.unstableMin) return "unstable";
  if (elapsedMin >= p.criticalMin) return "critical";
  if (elapsedMin >= p.worseningMin) return "worsening";
  return "stable";
}

export const RHYTHM_BY_STAGE: Record<Stage, string> = {
  stable: "NORMAL SINUS",
  worsening: "SINUS TACHYCARDIA",
  critical: "ATRIAL FIBRILLATION",
  unstable: "VENTRICULAR TACHYCARDIA",
  deceased: "ASYSTOLE",
};

const STAGE_DELTAS: Record<Stage, Partial<Record<keyof Vitals, number>>> = {
  stable: {},
  worsening: { hr: +14, bp_sys: -10, bp_dia: -6, spo2: -3, rr: +4 },
  critical: { hr: +30, bp_sys: -22, bp_dia: -14, spo2: -8, rr: +9, temp_c: -0.4 },
  unstable: { hr: +48, bp_sys: -38, bp_dia: -22, spo2: -16, rr: +14, temp_c: -1.0 },
  deceased: { hr: -200, bp_sys: -200, bp_dia: -200, spo2: -100, rr: -50 },
};

export function applyStage(base: Vitals, stage: Stage): Vitals {
  if (stage === "deceased") {
    return { temp_c: 35.0, hr: 0, bp_sys: 0, bp_dia: 0, spo2: 0, rr: 0 };
  }
  const d = STAGE_DELTAS[stage];
  return {
    temp_c: clamp(base.temp_c + (d.temp_c ?? 0), 33, 41),
    hr: Math.round(clamp(base.hr + (d.hr ?? 0), 0, 230)),
    bp_sys: Math.round(clamp(base.bp_sys + (d.bp_sys ?? 0), 40, 240)),
    bp_dia: Math.round(clamp(base.bp_dia + (d.bp_dia ?? 0), 30, 140)),
    spo2: Math.round(clamp(base.spo2 + (d.spo2 ?? 0), 50, 100)),
    rr: Math.round(clamp(base.rr + (d.rr ?? 0), 0, 50)),
  };
}

function clamp(n: number, min: number, max: number) {
  return Math.max(min, Math.min(max, n));
}

/** Compute effective elapsed minutes considering pause-back from correct treatments and accelerator complications. */
export function effectiveMinutes(opts: {
  rawMinutes: number;
  treatmentBenefitMin: number; // total game-minutes pushed back by correct tx
  complicationMin: number; // total accelerator minutes from wrong tx
}): number {
  return Math.max(0, opts.rawMinutes - opts.treatmentBenefitMin + opts.complicationMin);
}

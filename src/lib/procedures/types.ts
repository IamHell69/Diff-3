// Deterministic procedure simulator types.
// Each procedure is a sequence of phases; each phase has scored steps with
// MCQ-style action options. No AI required — fully offline, instant feedback.

export type Phase =
  | "consent"
  | "checklist"
  | "prep"
  | "anatomy"
  | "technique"
  | "post"
  | "documentation";

export const PHASE_LABEL: Record<Phase, string> = {
  consent: "Consent & Identification",
  checklist: "WHO Checklist",
  prep: "Preparation & PPE",
  anatomy: "Anatomy & Landmarks",
  technique: "Technique",
  post: "Post-procedure Care",
  documentation: "Documentation",
};

export interface ProcedureOption {
  id: string;
  label: string;
  /** Points awarded when this option is chosen. Negative = wrong action. */
  weight: number;
  /** If true, picking this auto-fails the procedure with a critical safety event. */
  criticalFail?: boolean;
  /** Short explanation shown after the user picks any option in this step. */
  feedback: string;
  /** Optional complication string added to the attempt log. */
  complication?: string;
}

export interface ProcedureStep {
  id: string;
  phase: Phase;
  prompt: string;
  /** Hint shown above the options ("Choose the next action…"). */
  instruction?: string;
  options: ProcedureOption[];
}

export interface ProcedureDefinition {
  id: string;
  name: string;
  shortName: string;
  category: "diagnostic" | "therapeutic" | "access" | "airway" | "soft-tissue";
  indication: string;
  description: string;
  estimatedMinutes: number;
  /** Difficulty 1-5 (UI badge). */
  difficulty: 1 | 2 | 3 | 4 | 5;
  steps: ProcedureStep[];
}

export interface StepLogEntry {
  stepId: string;
  optionId: string;
  weight: number;
  criticalFail: boolean;
  complication?: string;
  atSeconds: number;
}

export interface ScoreResult {
  score: number;
  maxScore: number;
  percent: number;
  grade: "A" | "B" | "C" | "D" | "F";
  pass: boolean;
  criticalFails: string[];
  complications: string[];
}

export function scoreAttempt(
  def: ProcedureDefinition,
  log: StepLogEntry[],
): ScoreResult {
  const maxScore = def.steps.reduce(
    (acc, s) => acc + Math.max(...s.options.map((o) => o.weight), 0),
    0,
  );
  const score = Math.max(0, log.reduce((acc, e) => acc + e.weight, 0));
  const criticalFails = log
    .filter((e) => e.criticalFail)
    .map((e) => {
      const step = def.steps.find((s) => s.id === e.stepId);
      const opt = step?.options.find((o) => o.id === e.optionId);
      return `${step?.prompt ?? e.stepId}: ${opt?.label ?? e.optionId}`;
    });
  const complications = log
    .map((e) => e.complication)
    .filter((c): c is string => Boolean(c));

  const percent = maxScore === 0 ? 0 : Math.round((score / maxScore) * 100);
  const pass = criticalFails.length === 0 && percent >= 60;

  let grade: ScoreResult["grade"];
  if (criticalFails.length > 0) grade = "F";
  else if (percent >= 90) grade = "A";
  else if (percent >= 80) grade = "B";
  else if (percent >= 70) grade = "C";
  else if (percent >= 60) grade = "D";
  else grade = "F";

  return { score, maxScore, percent, grade, pass, criticalFails, complications };
}

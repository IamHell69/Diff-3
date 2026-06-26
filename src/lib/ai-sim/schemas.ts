import { z } from "zod";

export const EmotionalStateZ = z.object({
  trust: z.number().min(0).max(100),
  fear: z.number().min(0).max(100),
  anxiety: z.number().min(0).max(100),
  pain: z.number().min(0).max(100),
  frustration: z.number().min(0).max(100),
  confusion: z.number().min(0).max(100),
});
export type EmotionalState = z.infer<typeof EmotionalStateZ>;

export const HiddenPatientZ = z.object({
  identity: z.object({
    name: z.string(), age: z.number(), sex: z.enum(["M", "F"]),
    occupation: z.string(), lifestyle: z.string(),
  }),
  presentation: z.object({
    chief_complaint: z.string(),
    onset: z.string(),
    progression: z.string(),
  }),
  disease: z.object({
    key: z.string(), label: z.string(), specialty: z.string(),
    complications: z.array(z.string()),
  }),
  history: z.object({
    pmh: z.array(z.string()),
    medications: z.array(z.string()),
    allergies: z.array(z.string()),
    family_history: z.array(z.string()),
    social_history: z.string(),
  }),
  risk_factors: z.array(z.string()),
  vitals: z.object({
    hr: z.number(), sbp: z.number(), dbp: z.number(),
    rr: z.number(), spo2: z.number(), temp: z.number(), gcs: z.number(),
  }),
  exam: z.array(z.object({ region: z.string(), finding: z.string() })),
  investigations: z.array(z.object({
    testId: z.string(), label: z.string(), result: z.string(),
    flag: z.enum(["low", "high", "critical", "normal"]).optional(),
    turnaroundMinutes: z.number(),
  })),
  hidden_diagnosis: z.string(),
  personality: z.object({ id: z.string(), label: z.string(), guidance: z.string() }),
  emotional: EmotionalStateZ,
});
export type HiddenPatient = z.infer<typeof HiddenPatientZ>;

export const DifficultyZ = z.enum(["medical_student", "intern", "resident", "consultant"]);
export type Difficulty = z.infer<typeof DifficultyZ>;

export const ManagementSubmissionZ = z.object({
  differentials: z.array(z.string()),
  working_diagnosis: z.string(),
  management_plan: z.string(),
  disposition: z.enum(["admit", "discharge", "refer", "emergency_intervention", "icu"]),
});
export type ManagementSubmission = z.infer<typeof ManagementSubmissionZ>;

// Hidden patient generator. Samples a random patient from the disease pool
// + personality pool while staying medically valid.
//
// Server-only (called from createServerFn handlers). No network calls —
// pure sampling, so it's free and instant.

import { DISEASES, pickDisease, type DiseaseTemplate, type Difficulty as DPD } from "./disease-pool";
import { randomPersonality } from "./personality";
import type { HiddenPatient } from "./schemas";

const FIRST_NAMES_M = ["Rahul", "James", "Arjun", "Michael", "Hassan", "David", "Wei", "Tom"];
const FIRST_NAMES_F = ["Priya", "Sarah", "Aisha", "Maria", "Emma", "Mei", "Fatima", "Olivia"];
const LAST_NAMES = ["Sharma", "Patel", "Khan", "Smith", "Lopez", "Chen", "Garcia", "Singh", "Brown", "Ahmed"];

function pick<T>(arr: readonly T[]): T { return arr[Math.floor(Math.random() * arr.length)]; }
function pickN<T>(arr: readonly T[], min: number, max: number): T[] {
  const n = Math.min(arr.length, min + Math.floor(Math.random() * (max - min + 1)));
  return [...arr].sort(() => Math.random() - 0.5).slice(0, n);
}
function pickRange([lo, hi]: [number, number]) {
  return Math.round((lo + Math.random() * (hi - lo)) * 10) / 10;
}

export interface GeneratePatientArgs {
  difficulty: DPD;
  specialty?: string;
}

export function generateHiddenPatient(args: GeneratePatientArgs): HiddenPatient {
  const disease: DiseaseTemplate = pickDisease({ difficulty: args.difficulty, specialty: args.specialty });
  const sex = pick(disease.sexes);
  const first = pick(sex === "M" ? FIRST_NAMES_M : FIRST_NAMES_F);
  const last = pick(LAST_NAMES);
  const age = Math.floor(disease.ageRange[0] + Math.random() * (disease.ageRange[1] - disease.ageRange[0] + 1));
  const personality = randomPersonality();

  // Consultant difficulty: add an extra comorbidity and slightly off-baseline vitals.
  const comorbidityCount: [number, number] =
    args.difficulty === "consultant" ? [2, 3] :
    args.difficulty === "resident" ? [1, 2] :
    args.difficulty === "intern" ? [0, 2] : [0, 1];

  return {
    identity: {
      name: `${first} ${last}`,
      age, sex,
      occupation: pick(disease.occupationPool),
      lifestyle: pick(["non-smoker, occasional alcohol", "20 cig/day, regular alcohol", "ex-smoker, no alcohol", "vegetarian, active"]),
    },
    presentation: {
      chief_complaint: pick(disease.chiefComplaintVariants),
      onset: pick(disease.onsetVariants),
      progression: pick(disease.progressionVariants),
    },
    disease: {
      key: disease.key, label: disease.label, specialty: disease.specialty,
      complications: disease.complications,
    },
    history: {
      pmh: pickN(disease.comorbidityPool, comorbidityCount[0], comorbidityCount[1]),
      medications: pickN(disease.medicationPool, 0, Math.min(3, disease.medicationPool.length)),
      allergies: Math.random() < 0.15 ? ["penicillin (rash)"] : [],
      family_history: Math.random() < 0.3 ? [`${pick(["father", "mother", "sibling"])} with ${pick(["MI", "diabetes", "stroke", "cancer"])}`] : [],
      social_history: pick([
        "Lives alone, independent.",
        "Lives with spouse and two children.",
        "Lives with elderly parent, primary carer.",
        "Recently divorced, lives alone.",
      ]),
    },
    risk_factors: pickN(disease.riskFactorPool, 1, Math.min(3, disease.riskFactorPool.length)),
    vitals: {
      hr: pickRange(disease.vitals.hr),
      sbp: pickRange(disease.vitals.sbp),
      dbp: pickRange(disease.vitals.dbp),
      rr: pickRange(disease.vitals.rr),
      spo2: pickRange(disease.vitals.spo2),
      temp: pickRange(disease.vitals.temp),
      gcs: disease.vitals.gcs,
    },
    exam: disease.examPool,
    investigations: disease.investigationPool,
    hidden_diagnosis: disease.label,
    personality: { id: personality.id, label: personality.label, guidance: personality.guidance },
    emotional: { trust: 50, fear: 50, anxiety: 55, pain: 60, frustration: 25, confusion: 20 },
  };
}

/** What the client/UI sees up front — name, age, sex, chief complaint only. */
export function publicSummary(p: HiddenPatient) {
  return {
    name: p.identity.name,
    age: p.identity.age,
    sex: p.identity.sex,
    chief_complaint: p.presentation.chief_complaint,
    personality_label: p.personality.label, // safe-ish for vibe; remove if too revealing
  };
}

export { DISEASES };

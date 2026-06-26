// Built-in disease templates for the AI Clinical Simulator (MVP).
// Each template defines pools the patient engine samples from, so two
// patients with the same disease never look identical.
//
// This is intentionally TypeScript (not a DB table) for MVP — easy to
// iterate. Migrate to `disease_templates` later without changing engine.

export type Sex = "M" | "F";
export type Difficulty = "medical_student" | "intern" | "resident" | "consultant";

export interface ExamFinding {
  region: string;        // free-text region key the parser will match against
  finding: string;       // what the doctor sees/feels/hears
}

export interface InvestigationResult {
  testId: string;        // canonical test name, lowercase
  label: string;         // display label
  result: string;        // formatted result with units
  flag?: "low" | "high" | "critical" | "normal";
  turnaroundMinutes: number;
}

export interface DiseaseTemplate {
  key: string;
  label: string;
  specialty: string;
  ageRange: [number, number];
  sexes: Sex[];
  difficultyMin: Difficulty;
  occupationPool: string[];
  chiefComplaintVariants: string[];
  onsetVariants: string[];
  progressionVariants: string[];
  comorbidityPool: string[];   // 0-3 sampled
  medicationPool: string[];    // 0-3 sampled
  riskFactorPool: string[];    // 1-4 sampled
  vitals: {                    // ranges; engine picks one value
    hr: [number, number]; sbp: [number, number]; dbp: [number, number];
    rr: [number, number]; spo2: [number, number]; temp: [number, number];
    gcs: number;
  };
  examPool: ExamFinding[];     // findings revealed when relevant region is examined
  investigationPool: InvestigationResult[];
  complications: string[];
}

export const DISEASES: DiseaseTemplate[] = [
  {
    key: "stemi_anterior",
    label: "Anterior STEMI",
    specialty: "cardiology",
    ageRange: [45, 78], sexes: ["M", "F"], difficultyMin: "medical_student",
    occupationPool: ["accountant", "taxi driver", "retired teacher", "construction worker", "shopkeeper"],
    chiefComplaintVariants: [
      "My chest has been hurting since this morning.",
      "I've got this crushing pressure in my chest.",
      "My chest feels like someone is sitting on it.",
    ],
    onsetVariants: ["about 2 hours ago", "since this morning", "started suddenly at rest"],
    progressionVariants: ["constant, not getting better", "comes in waves but mostly there", "worsening over the last hour"],
    comorbidityPool: ["hypertension", "type 2 diabetes", "hyperlipidaemia", "prior MI"],
    medicationPool: ["amlodipine 5mg", "atorvastatin 40mg", "metformin 1g BD", "aspirin 75mg"],
    riskFactorPool: ["smoker 20/day", "ex-smoker", "father had MI at 55", "obesity (BMI 32)", "sedentary"],
    vitals: { hr: [88, 110], sbp: [130, 170], dbp: [80, 100], rr: [18, 24], spo2: [94, 98], temp: [36.5, 37.2], gcs: 15 },
    examPool: [
      { region: "general", finding: "Diaphoretic, anxious, clutching chest." },
      { region: "cardiovascular", finding: "Regular tachycardia, no murmurs, no added sounds." },
      { region: "respiratory", finding: "Air entry equal, no crackles." },
      { region: "abdomen", finding: "Soft, non-tender." },
      { region: "neuro", finding: "GCS 15, no focal deficit." },
    ],
    investigationPool: [
      { testId: "ecg", label: "12-lead ECG", result: "ST elevation V1–V4, reciprocal depression II/III/aVF.", flag: "critical", turnaroundMinutes: 1 },
      { testId: "troponin", label: "High-sensitivity troponin", result: "850 ng/L (ref <14)", flag: "critical", turnaroundMinutes: 2 },
      { testId: "cbc", label: "Full blood count", result: "Hb 138, WCC 11.2, Plt 240", flag: "normal", turnaroundMinutes: 1 },
      { testId: "cxr", label: "Chest X-ray", result: "No acute consolidation, normal cardiac silhouette.", flag: "normal", turnaroundMinutes: 3 },
      { testId: "u&e", label: "U&E", result: "Na 138, K 4.1, Cr 88", flag: "normal", turnaroundMinutes: 2 },
    ],
    complications: ["VT arrest", "cardiogenic shock", "papillary muscle rupture"],
  },
  {
    key: "pe_submassive",
    label: "Pulmonary embolism (submassive)",
    specialty: "respiratory",
    ageRange: [30, 75], sexes: ["M", "F"], difficultyMin: "intern",
    occupationPool: ["software engineer", "long-haul truck driver", "flight attendant", "office worker"],
    chiefComplaintVariants: [
      "I suddenly can't catch my breath.",
      "My chest hurts when I breathe in.",
      "I felt dizzy and short of breath after my flight.",
    ],
    onsetVariants: ["yesterday evening", "about 6 hours ago", "right after I got off the plane"],
    progressionVariants: ["worse with deep breaths", "constant", "comes and goes"],
    comorbidityPool: ["recent surgery", "active cancer", "previous DVT", "obesity"],
    medicationPool: ["combined oral contraceptive", "tamoxifen", "nothing regular"],
    riskFactorPool: ["recent long-haul flight", "immobilised post-op", "family history of clotting", "smoker"],
    vitals: { hr: [105, 130], sbp: [100, 120], dbp: [60, 80], rr: [22, 30], spo2: [88, 94], temp: [36.8, 37.4], gcs: 15 },
    examPool: [
      { region: "general", finding: "Tachypnoeic, mildly cyanosed lips." },
      { region: "cardiovascular", finding: "Tachycardia, loud P2, no murmurs." },
      { region: "respiratory", finding: "Equal air entry, no crackles, pleuritic on right." },
      { region: "legs", finding: "Right calf swollen, tender, 3cm larger than left." },
    ],
    investigationPool: [
      { testId: "ecg", label: "12-lead ECG", result: "Sinus tachycardia, S1Q3T3 pattern, right axis.", flag: "high", turnaroundMinutes: 1 },
      { testId: "d-dimer", label: "D-dimer", result: "4.2 mg/L (ref <0.5)", flag: "critical", turnaroundMinutes: 2 },
      { testId: "ctpa", label: "CT Pulmonary Angiogram", result: "Filling defects right main and segmental pulmonary arteries; right heart strain.", flag: "critical", turnaroundMinutes: 7 },
      { testId: "abg", label: "Arterial blood gas", result: "pH 7.46, pO2 8.1, pCO2 3.8, HCO3 22", flag: "high", turnaroundMinutes: 2 },
      { testId: "troponin", label: "Troponin", result: "62 ng/L (ref <14)", flag: "high", turnaroundMinutes: 2 },
    ],
    complications: ["cardiac arrest", "haemodynamic collapse"],
  },
  {
    key: "dka",
    label: "Diabetic ketoacidosis",
    specialty: "endocrine",
    ageRange: [16, 55], sexes: ["M", "F"], difficultyMin: "medical_student",
    occupationPool: ["student", "barista", "graphic designer", "warehouse worker"],
    chiefComplaintVariants: [
      "I've been throwing up and feel terrible.",
      "I'm so thirsty and I keep peeing.",
      "My stomach hurts and I can't keep anything down.",
    ],
    onsetVariants: ["over the last two days", "since yesterday morning", "for about 3 days, worse today"],
    progressionVariants: ["getting worse, can't keep water down", "progressively worse", "rapidly worse today"],
    comorbidityPool: ["type 1 diabetes", "coeliac disease", "Hashimoto's"],
    medicationPool: ["insulin glargine 18u nocte", "insulin aspart at meals"],
    riskFactorPool: ["ran out of insulin 3 days ago", "recent gastroenteritis", "missed doses"],
    vitals: { hr: [110, 130], sbp: [95, 115], dbp: [55, 75], rr: [24, 32], spo2: [97, 100], temp: [36.4, 37.0], gcs: 14 },
    examPool: [
      { region: "general", finding: "Dehydrated, Kussmaul breathing, fruity breath." },
      { region: "abdomen", finding: "Diffuse tenderness, no peritonism, normal bowel sounds." },
      { region: "cardiovascular", finding: "Tachycardia, dry mucous membranes." },
    ],
    investigationPool: [
      { testId: "vbg", label: "Venous blood gas", result: "pH 7.18, HCO3 9, BE -16", flag: "critical", turnaroundMinutes: 2 },
      { testId: "glucose", label: "Capillary glucose", result: "28.4 mmol/L", flag: "critical", turnaroundMinutes: 1 },
      { testId: "ketones", label: "Beta-hydroxybutyrate", result: "5.6 mmol/L", flag: "critical", turnaroundMinutes: 2 },
      { testId: "u&e", label: "U&E", result: "Na 132, K 5.8, Cr 110, Urea 9.4", flag: "high", turnaroundMinutes: 2 },
      { testId: "cbc", label: "FBC", result: "WCC 14.5 (stress), Hb 145, Plt 290", flag: "high", turnaroundMinutes: 1 },
    ],
    complications: ["cerebral oedema", "severe hypokalaemia on treatment"],
  },
  {
    key: "appendicitis",
    label: "Acute appendicitis",
    specialty: "general_surgery",
    ageRange: [10, 45], sexes: ["M", "F"], difficultyMin: "medical_student",
    occupationPool: ["student", "teacher", "engineer", "nurse"],
    chiefComplaintVariants: [
      "My stomach has been hurting since yesterday.",
      "I've got really bad pain on my right side.",
      "I can't eat anything, my belly hurts.",
    ],
    onsetVariants: ["about 18 hours ago, central first", "started near my belly button yesterday"],
    progressionVariants: ["moved to the right and got worse", "constant, sharp now"],
    comorbidityPool: [], medicationPool: [],
    riskFactorPool: ["no relevant history"],
    vitals: { hr: [95, 115], sbp: [115, 135], dbp: [70, 85], rr: [16, 20], spo2: [98, 100], temp: [37.5, 38.4], gcs: 15 },
    examPool: [
      { region: "abdomen", finding: "Tender at McBurney's point with guarding; Rovsing positive." },
      { region: "general", finding: "Lying still, flushed, mildly febrile." },
    ],
    investigationPool: [
      { testId: "cbc", label: "FBC", result: "WCC 14.8, neutrophils 12.1, CRP 78", flag: "high", turnaroundMinutes: 1 },
      { testId: "us_abdo", label: "Ultrasound abdomen", result: "Non-compressible, dilated appendix 9mm, free fluid in RIF.", flag: "critical", turnaroundMinutes: 8 },
      { testId: "urinalysis", label: "Urinalysis", result: "Trace leukocytes, otherwise NAD; βhCG negative.", flag: "normal", turnaroundMinutes: 2 },
    ],
    complications: ["perforation", "appendix abscess"],
  },
  {
    key: "community_pneumonia",
    label: "Community-acquired pneumonia",
    specialty: "respiratory",
    ageRange: [25, 85], sexes: ["M", "F"], difficultyMin: "medical_student",
    occupationPool: ["retired", "teacher", "delivery driver", "office worker"],
    chiefComplaintVariants: [
      "I've had a fever and a really bad cough for a few days.",
      "I can't stop coughing and I'm bringing up yellow-green stuff.",
      "I'm feeling really weak with a high temperature.",
    ],
    onsetVariants: ["4 days ago", "for the last week, worse over 48 hours"],
    progressionVariants: ["worsening, now short of breath", "fevers spiking at night"],
    comorbidityPool: ["COPD", "diabetes", "asthma"],
    medicationPool: ["salbutamol inhaler", "tiotropium", "metformin"],
    riskFactorPool: ["smoker", "recent viral URTI", "missed flu vaccine"],
    vitals: { hr: [98, 115], sbp: [110, 130], dbp: [65, 80], rr: [22, 28], spo2: [88, 93], temp: [38.4, 39.6], gcs: 15 },
    examPool: [
      { region: "respiratory", finding: "Right basal crackles, bronchial breathing, dullness to percussion." },
      { region: "general", finding: "Febrile, tachypnoeic, productive cough." },
    ],
    investigationPool: [
      { testId: "cxr", label: "Chest X-ray", result: "Right lower lobe consolidation.", flag: "high", turnaroundMinutes: 3 },
      { testId: "cbc", label: "FBC", result: "WCC 18.2, neutrophils 15.4, CRP 245", flag: "critical", turnaroundMinutes: 1 },
      { testId: "u&e", label: "U&E", result: "Urea 8.1, Cr 110, Na 132", flag: "high", turnaroundMinutes: 2 },
      { testId: "blood_culture", label: "Blood cultures", result: "Streptococcus pneumoniae isolated (preliminary).", flag: "critical", turnaroundMinutes: 30 },
      { testId: "abg", label: "ABG", result: "pH 7.42, pO2 8.6, pCO2 4.3", flag: "high", turnaroundMinutes: 2 },
    ],
    complications: ["sepsis", "parapneumonic effusion"],
  },
  {
    key: "sah",
    label: "Subarachnoid haemorrhage",
    specialty: "neurology",
    ageRange: [35, 70], sexes: ["M", "F"], difficultyMin: "resident",
    occupationPool: ["lawyer", "chef", "retired", "consultant"],
    chiefComplaintVariants: [
      "The worst headache of my life hit me out of nowhere.",
      "My head suddenly exploded with pain.",
      "Sudden severe headache and I feel sick.",
    ],
    onsetVariants: ["1 hour ago, instantly", "while I was straining on the toilet"],
    progressionVariants: ["constant, severe", "now with neck stiffness and vomiting"],
    comorbidityPool: ["hypertension", "polycystic kidney disease"],
    medicationPool: ["amlodipine", "ramipril"],
    riskFactorPool: ["smoker", "family history of stroke", "uncontrolled hypertension"],
    vitals: { hr: [82, 100], sbp: [165, 200], dbp: [95, 115], rr: [16, 20], spo2: [97, 100], temp: [36.8, 37.3], gcs: 14 },
    examPool: [
      { region: "neuro", finding: "GCS 14 (E4V4M6), photophobia, neck stiffness, Kernig positive." },
      { region: "cardiovascular", finding: "Hypertensive, regular rhythm." },
      { region: "fundoscopy", finding: "Possible subhyaloid haemorrhage." },
    ],
    investigationPool: [
      { testId: "ct_head", label: "Non-contrast CT head", result: "Hyperdense blood in basal cisterns and Sylvian fissure.", flag: "critical", turnaroundMinutes: 7 },
      { testId: "cbc", label: "FBC", result: "Hb 142, WCC 11, Plt 230", flag: "normal", turnaroundMinutes: 1 },
      { testId: "coag", label: "Coagulation", result: "INR 1.0, APTT 30", flag: "normal", turnaroundMinutes: 3 },
      { testId: "ecg", label: "ECG", result: "Deep T-wave inversion, prolonged QT.", flag: "high", turnaroundMinutes: 1 },
    ],
    complications: ["rebleed", "hydrocephalus", "vasospasm"],
  },
];

export function pickDisease(args: { difficulty: Difficulty; specialty?: string }): DiseaseTemplate {
  let pool = DISEASES;
  if (args.specialty) pool = pool.filter((d) => d.specialty === args.specialty);
  if (!pool.length) pool = DISEASES;
  // Difficulty: higher tiers can include all lower-tier diseases but with twists.
  const ranking: Record<Difficulty, number> = {
    medical_student: 0, intern: 1, resident: 2, consultant: 3,
  };
  pool = pool.filter((d) => ranking[d.difficultyMin] <= ranking[args.difficulty]);
  if (!pool.length) pool = DISEASES;
  return pool[Math.floor(Math.random() * pool.length)];
}

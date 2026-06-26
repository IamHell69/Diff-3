// Fixed bedside-exam taxonomy + history categories (client-side mirror of DB catalog).

export interface ExamSubItem {
  slug: string;
  label: string;
  technique: "INSPECTION" | "PALPATION" | "PERCUSSION" | "AUSCULTATION";
  durationMin: number;
}

export interface ExamSystem {
  key: string;
  label: string;
  items: ExamSubItem[];
}

export const EXAM_SYSTEMS: ExamSystem[] = [
  {
    key: "general",
    label: "General Examination",
    items: [
      { slug: "gen_appearance", label: "Appearance & Distress", technique: "INSPECTION", durationMin: 1 },
      { slug: "gen_skin", label: "Skin Color & Turgor", technique: "INSPECTION", durationMin: 1 },
      { slug: "gen_extremities", label: "Extremities (Edema/Club)", technique: "INSPECTION", durationMin: 1 },
      { slug: "gen_hydration", label: "Hydration State", technique: "INSPECTION", durationMin: 1 },
    ],
  },
  {
    key: "cvs",
    label: "Cardiovascular Exam",
    items: [
      { slug: "cvs_inspection", label: "Inspection (Chest Scars)", technique: "INSPECTION", durationMin: 1 },
      { slug: "cvs_apex", label: "Palpation (Apex Beat)", technique: "PALPATION", durationMin: 1 },
      { slug: "cvs_auscult", label: "Cardiac Auscultation", technique: "AUSCULTATION", durationMin: 2 },
      { slug: "cvs_jvp", label: "JVP & Pulses", technique: "PALPATION", durationMin: 1 },
    ],
  },
  {
    key: "resp",
    label: "Respiratory Exam",
    items: [
      { slug: "resp_inspection", label: "Inspection (Accessory Muscle)", technique: "INSPECTION", durationMin: 1 },
      { slug: "resp_palp", label: "Palpation (Chest Expansion)", technique: "PALPATION", durationMin: 1 },
      { slug: "resp_perc", label: "Lung Percussion", technique: "PERCUSSION", durationMin: 2 },
      { slug: "resp_auscult", label: "Lung Auscultation", technique: "AUSCULTATION", durationMin: 2 },
    ],
  },
  {
    key: "gi",
    label: "Gastrointestinal Exam",
    items: [
      { slug: "gi_inspection", label: "Abdominal Inspection", technique: "INSPECTION", durationMin: 1 },
      { slug: "gi_palp", label: "Palpation", technique: "PALPATION", durationMin: 1 },
      { slug: "gi_perc", label: "Percussion", technique: "PERCUSSION", durationMin: 2 },
      { slug: "gi_auscult", label: "Auscultation", technique: "AUSCULTATION", durationMin: 2 },
    ],
  },
  {
    key: "neuro",
    label: "Neurological Exam",
    items: [
      { slug: "neuro_gcs", label: "Mental Status (GCS)", technique: "INSPECTION", durationMin: 1 },
      { slug: "neuro_cn", label: "Cranial Nerves (CN II–XII)", technique: "INSPECTION", durationMin: 1 },
      { slug: "neuro_motor", label: "Motor Power & Reflexes", technique: "PALPATION", durationMin: 1 },
      { slug: "neuro_sensory", label: "Sensory Assessment", technique: "PALPATION", durationMin: 1 },
      { slug: "neuro_coord", label: "Coordination & Gait", technique: "INSPECTION", durationMin: 1 },
    ],
  },
];

export const TOTAL_EXAM_COUNT = EXAM_SYSTEMS.reduce((n, s) => n + s.items.length, 0);

export interface HistoryCategory {
  key: string;
  label: string;
  prompt: string; // template question used to seed the AI patient
}

export const HISTORY_CATEGORIES: HistoryCategory[] = [
  { key: "onset", label: "Onset Timeline", prompt: "When exactly did your symptoms begin, and how have they changed since then?" },
  { key: "character", label: "Symptom Character", prompt: "Can you describe what the symptom feels like, where it is, and what makes it better or worse?" },
  { key: "pmh", label: "Past Medical History", prompt: "What medical conditions have you had in the past, including any hospital admissions or surgeries?" },
  { key: "meds", label: "Medication Review", prompt: "What medicines do you take regularly, and have you started or stopped anything recently? Any allergies?" },
  { key: "family", label: "Family History", prompt: "Do any close family members have similar problems, heart disease, diabetes, cancer or other major illnesses?" },
  { key: "social", label: "Social History", prompt: "Tell me about your work, who you live with, and whether you smoke, drink alcohol, or use any recreational drugs." },
];

export const SURGICAL_DEPARTMENTS = [
  "General Surgery",
  "Cardiothoracic Surgery",
  "Neurosurgery",
  "Orthopaedic Surgery",
  "Vascular Surgery",
  "Urology",
  "ENT Surgery",
  "Obstetrics & Gynaecology",
];

export const DISPOSITIONS = [
  { key: "discharge", label: "Discharge Home" },
  { key: "admit", label: "Admit to Ward" },
  { key: "icu", label: "Admit to ICU" },
  { key: "refer", label: "Refer Surgery" },
  { key: "transfer", label: "Transfer Out" },
];

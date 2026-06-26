// Client-side investigation catalog mirror + per-disease result templates.

export interface InvestigationDef {
  slug: string;
  name: string;
  category: string;
  description: string;
  estMinutes: number;
  costInr: number;
  unit?: string;
  referenceRange?: string;
}

// Adult reference ranges (mirrors investigations_catalog migration).
export const REFERENCE_RANGES: Record<string, { unit?: string; range: string }> = {
  cbc: { range: "Hb 13-17 g/dL · WBC 4-11 ×10⁹/L · Plt 150-400" },
  coag: { range: "INR 0.9-1.2 · aPTT 25-35 s" },
  ddimer: { unit: "ng/mL", range: "<500" },
  crp: { unit: "mg/L", range: "<5" },
  esr: { unit: "mm/hr", range: "M <15 · F <20" },
  electrolytes: { unit: "mmol/L", range: "Na 135-145 · K 3.5-5.0 · Cl 98-107" },
  rft: { range: "Urea 2.5-7.5 mmol/L · Cr 60-110 µmol/L" },
  lft: { range: "ALT 7-56 · AST 10-40 U/L · Bili <21 µmol/L" },
  rbs: { unit: "mmol/L", range: "3.9-7.8" },
  hba1c: { unit: "%", range: "<5.7 (DM ≥6.5)" },
  lipid: { unit: "mmol/L", range: "LDL <3.0 · HDL >1.0 · TG <1.7" },
  amylase: { unit: "U/L", range: "30-110" },
  lactate: { unit: "mmol/L", range: "0.5-2.2" },
  abg: { range: "pH 7.35-7.45 · pCO₂ 35-45 · pO₂ 80-100 · HCO₃ 22-26" },
  tft: { range: "TSH 0.4-4.0 mIU/L · fT4 9-25 pmol/L" },
  troponin: { unit: "ng/L", range: "<14 (hs-TnT)" },
  ecg: { range: "Sinus rhythm, rate 60-100" },
  echo: { range: "LVEF >55%, no RWMA" },
  holter: { range: "No significant arrhythmia" },
  cxr: { range: "Clear lung fields, normal cardiac silhouette" },
  ctbrain: { range: "No acute haemorrhage or mass effect" },
  ctthorax: { range: "No PE, no consolidation" },
  ctabd: { range: "No free fluid or acute pathology" },
  mribrain: { range: "No infarct or mass lesion" },
  usgabd: { range: "Normal hepatobiliary and renal anatomy" },
  urinalysis: { range: "No protein, blood, leucocytes, or nitrites" },
  urineculture: { range: "No growth at 48 hrs" },
  bloodculture: { range: "No growth at 5 days" },
  sputumcs: { range: "Normal flora" },
  genexpert: { range: "MTB not detected" },
  malaria: { range: "Negative" },
  dengue: { range: "NS1 negative, IgM/IgG negative" },
  hiv: { range: "Non-reactive" },
  widal: { range: "Titres <1:80" },
  pef: { unit: "L/min", range: "Predicted ±20%" },
  pft: { range: "FEV1/FVC >0.7" },
  eeg: { range: "Normal background, no epileptiform activity" },
  lp: { range: "CSF clear · WBC <5 · Protein 15-45 · Glucose 2.5-4.5" },
  egd: { range: "Normal mucosa, no lesions" },
  colonoscopy: { range: "Normal mucosa to caecum" },
};

// Turnaround times updated per spec sheet (June 2026).
export const INVESTIGATIONS: InvestigationDef[] = [
  { slug: "cbc", name: "Complete Blood Count", category: "Hematology", description: "Hemoglobin, WBC differential, platelets.", estMinutes: 1, costInr: 200 },
  { slug: "electrolytes", name: "Serum Electrolytes (Na/K/Cl)", category: "Biochemistry", description: "Sodium, potassium, chloride.", estMinutes: 1, costInr: 250 },
  { slug: "rft", name: "Renal Function Test", category: "Biochemistry", description: "Urea, creatinine, eGFR.", estMinutes: 2, costInr: 300 },
  { slug: "lft", name: "Liver Function Test", category: "Biochemistry", description: "AST, ALT, bilirubin, ALP, albumin.", estMinutes: 2, costInr: 350 },
  { slug: "troponin", name: "Troponin I/T", category: "Cardiac", description: "High-sensitivity cardiac troponin for myocardial injury.", estMinutes: 3, costInr: 800 },
  { slug: "crp", name: "C-Reactive Protein", category: "Inflammation", description: "Acute-phase reactant.", estMinutes: 2, costInr: 400 },
  { slug: "esr", name: "ESR", category: "Inflammation", description: "Erythrocyte sedimentation rate.", estMinutes: 2, costInr: 200 },
  { slug: "rbs", name: "Random Blood Sugar", category: "Biochemistry", description: "Point-of-care glucose.", estMinutes: 1, costInr: 80 },
  { slug: "hba1c", name: "HbA1c", category: "Endocrine", description: "3-month glycaemic control.", estMinutes: 2, costInr: 500 },
  { slug: "abg", name: "Arterial Blood Gas", category: "Biochemistry", description: "pH, pO2, pCO2, HCO3, lactate.", estMinutes: 1, costInr: 600 },
  { slug: "coag", name: "Coagulation Profile (PT/INR)", category: "Hematology", description: "Clotting screen.", estMinutes: 2, costInr: 500 },
  { slug: "ddimer", name: "D-Dimer", category: "Hematology", description: "VTE rule-out.", estMinutes: 2, costInr: 700 },
  { slug: "lactate", name: "Serum Lactate", category: "Biochemistry", description: "Tissue perfusion marker.", estMinutes: 2, costInr: 300 },
  { slug: "lipid", name: "Lipid Profile", category: "Biochemistry", description: "Total cholesterol, LDL, HDL, TG.", estMinutes: 1, costInr: 400 },
  { slug: "tft", name: "Thyroid Function (TSH/T3/T4)", category: "Endocrine", description: "Thyroid axis.", estMinutes: 2, costInr: 600 },
  { slug: "urinalysis", name: "Urinalysis", category: "Microbiology", description: "Dipstick + microscopy.", estMinutes: 1, costInr: 150 },
  { slug: "urineculture", name: "Urine Culture & Sensitivity", category: "Microbiology", description: "Urine MC&S (48h).", estMinutes: 4, costInr: 500 },
  { slug: "ecg", name: "12-Lead ECG", category: "Cardiac", description: "Resting electrocardiogram.", estMinutes: 3, costInr: 200 },
  { slug: "echo", name: "Echocardiogram (TTE)", category: "Cardiac", description: "Trans-thoracic echo.", estMinutes: 3, costInr: 2000 },
  { slug: "holter", name: "Holter Monitor", category: "Cardiac", description: "24-hour ambulatory ECG.", estMinutes: 2, costInr: 1500 },
  { slug: "cxr", name: "Chest X-Ray", category: "Radiology", description: "PA chest film.", estMinutes: 2, costInr: 400 },
  { slug: "ctthorax", name: "CT Thorax (with contrast)", category: "Radiology", description: "High-resolution thoracic CT.", estMinutes: 2, costInr: 4500 },
  { slug: "pef", name: "Peak Expiratory Flow", category: "Respiratory", description: "Bedside PEF meter.", estMinutes: 1, costInr: 100 },
  { slug: "pft", name: "Pulmonary Function Test", category: "Respiratory", description: "Spirometry.", estMinutes: 1, costInr: 1200 },
  { slug: "sputumcs", name: "Sputum Culture & Sensitivity", category: "Microbiology", description: "Sputum MC&S.", estMinutes: 3, costInr: 500 },
  { slug: "usgabd", name: "USG Abdomen", category: "Radiology", description: "Bedside abdominal ultrasound.", estMinutes: 2, costInr: 1000 },
  { slug: "ctabd", name: "CT Abdomen/Pelvis", category: "Radiology", description: "Contrast CT abd/pelvis.", estMinutes: 4, costInr: 5000 },
  { slug: "egd", name: "Upper GI Endoscopy (EGD)", category: "Procedure", description: "Diagnostic OGD.", estMinutes: 4, costInr: 4000 },
  { slug: "colonoscopy", name: "Colonoscopy", category: "Procedure", description: "Lower GI endoscopy.", estMinutes: 4, costInr: 5000 },
  { slug: "amylase", name: "Serum Amylase / Lipase", category: "Biochemistry", description: "Pancreatic enzymes.", estMinutes: 1, costInr: 400 },
  { slug: "ctbrain", name: "CT Brain (non-contrast)", category: "Radiology", description: "Plain CT — bleed/infarct rule-out.", estMinutes: 2, costInr: 3500 },
  { slug: "mribrain", name: "MRI Brain", category: "Radiology", description: "MRI head with DWI.", estMinutes: 3, costInr: 7500 },
  { slug: "lp", name: "Lumbar Puncture (CSF)", category: "Procedure", description: "CSF cytology, biochem, culture.", estMinutes: 3, costInr: 1500 },
  { slug: "eeg", name: "EEG", category: "Neurology", description: "Surface electroencephalogram.", estMinutes: 2, costInr: 2500 },
  { slug: "bloodculture", name: "Blood Cultures (×2)", category: "Microbiology", description: "Aerobic + anaerobic, 2 sets.", estMinutes: 2, costInr: 800 },
  { slug: "malaria", name: "Malaria Smear / RDT", category: "Microbiology", description: "Thick & thin film + rapid test.", estMinutes: 2, costInr: 200 },
  { slug: "dengue", name: "Dengue NS1 + IgM/IgG", category: "Microbiology", description: "Dengue panel.", estMinutes: 2, costInr: 700 },
  { slug: "widal", name: "Widal Test", category: "Microbiology", description: "Typhoid agglutinins.", estMinutes: 2, costInr: 250 },
  { slug: "hiv", name: "HIV Rapid Test", category: "Microbiology", description: "HIV 1/2 antibody rapid.", estMinutes: 3, costInr: 300 },
  { slug: "genexpert", name: "Sputum GeneXpert MTB/RIF", category: "Microbiology", description: "Molecular MTB DNA + rifampicin resistance.", estMinutes: 3, costInr: 1500 },
];

export const INVESTIGATION_BY_SLUG: Record<string, InvestigationDef> = Object.fromEntries(
  INVESTIGATIONS.map((i) => [i.slug, i]),
);

// Disease → relevant test slugs + canned abnormal-result text. The case workstation
// uses these to pick whether a given ordered test returns "abnormal" or generic normal.
const RELEVANT: Record<string, Record<string, string>> = {
  stemi: {
    ecg: "ST-elevation in leads II, III, aVF with reciprocal changes — inferior STEMI.",
    troponin: "Troponin I markedly elevated at 12.4 ng/mL (ref <0.04).",
    cbc: "WBC 11.2 ×10⁹/L, otherwise unremarkable.",
    cxr: "No acute pulmonary congestion. Heart size normal.",
    echo: "Hypokinesia of the inferior wall, EF 42%.",
  },
  asthma: {
    pef: "PEF 180 L/min — ~40% of predicted.",
    cxr: "Hyperinflation. No focal consolidation.",
    abg: "pH 7.36, pCO2 38 (rising), pO2 72 — exhaustion physiology.",
    cbc: "Mild eosinophilia.",
  },
  sepsis: {
    cbc: "WBC 18.4 ×10⁹/L with left shift, platelets 102.",
    crp: "CRP 184 mg/L.",
    lactate: "Lactate 4.2 mmol/L.",
    bloodculture: "Pending — preliminary growth at 12h.",
    abg: "Metabolic acidosis with respiratory compensation.",
  },
  dka: {
    rbs: "Glucose 384 mg/dL.",
    abg: "pH 7.18, HCO3 9, anion gap 22 — high anion-gap metabolic acidosis.",
    electrolytes: "Na 132, K 5.6, Cl 96.",
    urinalysis: "Ketones 4+, glucose 4+.",
  },
  pneumonia: {
    cxr: "Right lower lobe consolidation with air bronchograms.",
    cbc: "WBC 16.1 ×10⁹/L with neutrophilia.",
    crp: "CRP 142 mg/L.",
    sputumcs: "Gram-positive diplococci on Gram stain.",
  },
  stroke: {
    ctbrain: "Hyperdense MCA sign on the left, early loss of grey-white differentiation.",
    mribrain: "Acute infarct in left MCA territory on DWI.",
    ecg: "Atrial fibrillation, rate ~96.",
  },
  pe: {
    ddimer: "D-Dimer markedly elevated at 4.8 µg/mL.",
    ctthorax: "Filling defect in right main pulmonary artery — acute PE.",
    abg: "Hypoxia with respiratory alkalosis.",
    ecg: "S1Q3T3 pattern with sinus tachycardia.",
  },
  appendicitis: {
    cbc: "WBC 14.8 ×10⁹/L with neutrophilia.",
    crp: "CRP 78 mg/L.",
    usgabd: "Non-compressible blind-ended tubular structure in RIF, 9mm diameter.",
    ctabd: "Inflamed appendix with peri-appendiceal fat stranding.",
  },
  meningitis: {
    lp: "CSF turbid; WBC 1840 (95% neutrophils), protein 1.8 g/L, glucose 1.2 mmol/L (low).",
    cbc: "WBC 19.2 ×10⁹/L.",
    bloodculture: "Pending.",
    ctbrain: "No mass effect, no hydrocephalus.",
  },
  gi_bleed: {
    cbc: "Hb 7.8 g/dL, MCV 84.",
    coag: "INR 1.6.",
    egd: "Forrest IIa duodenal ulcer with visible vessel.",
    lft: "Within normal limits.",
  },
};

const NORMAL_BY_CATEGORY: Record<string, string> = {
  Hematology: "Within normal limits.",
  Biochemistry: "Within normal limits.",
  Cardiac: "No acute changes.",
  Inflammation: "Within normal limits.",
  Radiology: "No acute abnormality identified.",
  Respiratory: "Within normal limits.",
  Microbiology: "No growth / negative.",
  Endocrine: "Within reference range.",
  Procedure: "No abnormal findings.",
  Neurology: "Background rhythm preserved.",
};

export function resultFor(
  diseaseKey: string,
  inv: InvestigationDef,
): { result: string; abnormal: boolean } {
  const map = RELEVANT[diseaseKey] ?? {};
  if (map[inv.slug]) return { result: map[inv.slug], abnormal: true };
  return { result: NORMAL_BY_CATEGORY[inv.category] ?? "Within normal limits.", abnormal: false };
}

// Heuristic: derive a disease key from the case slug / correct diagnosis.
const DISEASE_KEYS = Object.keys(RELEVANT);

export function diseaseKeyFor(caseSlug: string, correctDx: string): string {
  const hay = `${caseSlug} ${correctDx}`.toLowerCase();
  for (const k of DISEASE_KEYS) {
    if (hay.includes(k)) return k;
  }
  // Aliases
  if (hay.includes("myocardial") || hay.includes("mi ")) return "stemi";
  if (hay.includes("ketoacid")) return "dka";
  if (hay.includes("pulmonary embol")) return "pe";
  if (hay.includes("cerebrovascular") || hay.includes("cva")) return "stroke";
  if (hay.includes("upper gi") || hay.includes("haematemesis")) return "gi_bleed";
  return "stemi";
}

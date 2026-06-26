// Per-disease bedside-exam finding templates. The workstation feeds the
// patient's correct-diagnosis disease key + the sub-exam slug and gets back a
// short finding sentence + whether it's abnormal.

const RELEVANT: Record<string, Record<string, string>> = {
  stemi: {
    gen_appearance: "Diaphoretic, clutching chest, looks acutely unwell.",
    gen_skin: "Pale, cool peripheries.",
    cvs_apex: "Apex non-displaced, no thrill.",
    cvs_auscult: "S1 S2 audible with soft S4 gallop; no murmurs.",
    cvs_jvp: "JVP not raised; pulses regular but weak.",
    resp_auscult: "Few bibasal crackles.",
  },
  asthma: {
    gen_appearance: "Sitting forward, speaking in short phrases, anxious.",
    resp_inspection: "Use of accessory muscles, intercostal recession.",
    resp_palp: "Reduced chest expansion bilaterally.",
    resp_perc: "Hyper-resonant percussion note throughout.",
    resp_auscult: "Widespread polyphonic expiratory wheeze; prolonged expiratory phase.",
  },
  sepsis: {
    gen_appearance: "Drowsy, mottled, peripherally shut down.",
    gen_skin: "Cool clammy skin; prolonged CRT >3s.",
    gen_hydration: "Dry mucous membranes; reduced skin turgor.",
    cvs_jvp: "JVP flat; tachycardia with low-volume pulse.",
    resp_auscult: "Bibasal crackles, possibly source consolidation.",
  },
  dka: {
    gen_appearance: "Lethargic, deep sighing breathing.",
    gen_hydration: "Severely dehydrated — sunken eyes, dry tongue.",
    resp_inspection: "Kussmaul respiration noted.",
    resp_auscult: "Vesicular breath sounds; no added sounds.",
    gi_palp: "Mild diffuse abdominal tenderness, no guarding.",
  },
  pneumonia: {
    gen_appearance: "Febrile, flushed, mildly distressed.",
    resp_inspection: "Reduced movement on the affected side.",
    resp_palp: "Increased tactile fremitus over right lower zone.",
    resp_perc: "Dull percussion note right lower zone.",
    resp_auscult: "Bronchial breathing and coarse crackles in right lower zone.",
  },
  stroke: {
    gen_appearance: "Right facial droop, dysarthric speech.",
    neuro_gcs: "GCS 13 (E3 V4 M6).",
    neuro_cn: "Right UMN facial weakness; gaze preference to the left.",
    neuro_motor: "Right hemiparesis 2/5 power, hyperreflexia, upgoing plantar.",
    neuro_coord: "Unable to assess gait — bedbound.",
  },
  pe: {
    gen_appearance: "Anxious, tachypnoeic, mildly cyanosed.",
    cvs_jvp: "Raised JVP; loud P2.",
    resp_auscult: "Vesicular breath sounds, no added sounds.",
    gen_extremities: "Right calf swollen, tender, ↑ circumference 3cm.",
  },
  appendicitis: {
    gen_appearance: "Lies still, guarded, prefers right hip flexed.",
    gi_inspection: "No distension, no visible scars.",
    gi_palp: "Tenderness + guarding at McBurney's; positive Rovsing.",
    gi_perc: "Localised percussion tenderness in RIF.",
    gi_auscult: "Bowel sounds reduced over RIF.",
  },
  meningitis: {
    gen_appearance: "Photophobic, irritable.",
    neuro_gcs: "GCS 14 (E3 V5 M6).",
    neuro_cn: "Nuchal rigidity, positive Kernig and Brudzinski signs.",
    gen_skin: "Non-blanching petechial rash on trunk.",
  },
  gi_bleed: {
    gen_appearance: "Pale, mildly confused.",
    gen_skin: "Cool peripheries, slow CRT.",
    cvs_jvp: "JVP flat; postural drop on sitting up.",
    gi_palp: "Soft, mild epigastric tenderness; no peritonism.",
    gi_auscult: "Hyperactive bowel sounds.",
  },
};

const TECHNIQUE_NORMAL: Record<string, string> = {
  INSPECTION: "No abnormality on inspection.",
  PALPATION: "No tenderness, masses, or abnormal pulsations.",
  PERCUSSION: "Resonant / tympanic as expected; no shifting dullness.",
  AUSCULTATION: "Vesicular breath sounds / regular heart sounds; no added sounds.",
};

export function examFindingFor(
  diseaseKey: string,
  slug: string,
  technique: string,
): { finding: string; abnormal: boolean } {
  const m = RELEVANT[diseaseKey] ?? {};
  if (m[slug]) return { finding: m[slug], abnormal: true };
  return {
    finding: TECHNIQUE_NORMAL[technique] ?? "Unremarkable.",
    abnormal: false,
  };
}

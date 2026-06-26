// Indian MBBS (NMC/CBME) 5-year curriculum.
// Used by /live/curriculum to render a year-by-year plan and by /live/tutor
// to suggest revision topics.

export interface CurriculumSubject {
  name: string;
  // Specialty slugs that map (loosely) to case_attempts.specialty values
  // so we can show progress / pull recent attempts.
  specialtyKeys: string[];
  objectives: string[];
}

export interface CurriculumYear {
  year: 1 | 2 | 3 | 4 | 5;
  label: string;
  phase: string;
  blurb: string;
  subjects: CurriculumSubject[];
}

export const MBBS_CURRICULUM: CurriculumYear[] = [
  {
    year: 1,
    label: "Year 1 — Pre-Clinical",
    phase: "First Professional",
    blurb: "Foundations: how the body is built and how it works.",
    subjects: [
      {
        name: "Anatomy",
        specialtyKeys: ["anatomy"],
        objectives: ["Gross anatomy region-wise", "Embryology", "Histology", "Surface anatomy & landmarks"],
      },
      {
        name: "Physiology",
        specialtyKeys: ["physiology"],
        objectives: ["Cell & nerve physiology", "Cardiovascular & respiratory function", "Renal & GI physiology", "Endocrine & reproduction"],
      },
      {
        name: "Biochemistry",
        specialtyKeys: ["biochemistry"],
        objectives: ["Macromolecules & enzymes", "Carbohydrate / lipid / protein metabolism", "Acid-base & nutrition", "Molecular biology basics"],
      },
      {
        name: "Foundation Course / Community Orientation",
        specialtyKeys: ["community"],
        objectives: ["Communication", "Ethics & professionalism", "BLS basics", "Field visits"],
      },
    ],
  },
  {
    year: 2,
    label: "Year 2 — Para-Clinical",
    phase: "Second Professional",
    blurb: "Mechanisms of disease, drugs, and the bugs that cause it.",
    subjects: [
      {
        name: "Pathology",
        specialtyKeys: ["pathology"],
        objectives: ["General + systemic pathology", "Neoplasia", "Haematology", "Clinical pathology basics"],
      },
      {
        name: "Pharmacology",
        specialtyKeys: ["pharmacology"],
        objectives: ["General principles & PK/PD", "Autonomic & CNS pharmacology", "CVS / respiratory drugs", "Antimicrobials & chemotherapy"],
      },
      {
        name: "Microbiology",
        specialtyKeys: ["microbiology"],
        objectives: ["Bacteriology", "Virology", "Mycology & parasitology", "Immunology & infection control"],
      },
      {
        name: "Forensic Medicine & Toxicology",
        specialtyKeys: ["forensic"],
        objectives: ["Medico-legal autopsy", "Injuries & asphyxial deaths", "Toxicology", "Medical ethics & jurisprudence"],
      },
    ],
  },
  {
    year: 3,
    label: "Year 3 — Para to Clinical Bridge",
    phase: "Second Pro Continued",
    blurb: "Specialties that bridge into bedside medicine.",
    subjects: [
      {
        name: "Community Medicine / PSM",
        specialtyKeys: ["community"],
        objectives: ["Epidemiology", "Biostatistics", "National health programmes", "Family health & nutrition"],
      },
      {
        name: "Otorhinolaryngology (ENT)",
        specialtyKeys: ["ent"],
        objectives: ["Ear disease & hearing loss", "Nose & paranasal sinuses", "Throat & larynx", "Head & neck emergencies"],
      },
      {
        name: "Ophthalmology",
        specialtyKeys: ["ophthalmology"],
        objectives: ["Refractive errors & glaucoma", "Red eye, uveitis, cataract", "Diabetic & hypertensive retinopathy", "Ocular emergencies"],
      },
      {
        name: "Clinical Postings Begin",
        specialtyKeys: ["clinical"],
        objectives: ["History & physical examination", "Bedside reasoning", "OPD exposure", "Ward rounds"],
      },
    ],
  },
  {
    year: 4,
    label: "Year 4 — Core Clinical",
    phase: "Third Professional Part I & II",
    blurb: "The four big clinical disciplines, full immersion.",
    subjects: [
      {
        name: "General Medicine",
        specialtyKeys: ["cardiology", "respiratory", "endocrine", "neurology", "gastroenterology", "nephrology", "medicine"],
        objectives: ["Cardio-respiratory disease", "Endocrine & metabolic", "Neurology & stroke", "Infectious diseases"],
      },
      {
        name: "General Surgery",
        specialtyKeys: ["general_surgery", "surgery"],
        objectives: ["Trauma & resuscitation", "Acute abdomen", "GI & hepatobiliary surgery", "Surgical oncology basics"],
      },
      {
        name: "Obstetrics & Gynaecology",
        specialtyKeys: ["obgyn", "obstetrics"],
        objectives: ["Normal labour & antenatal care", "High-risk pregnancy", "Gynae malignancies", "Family planning"],
      },
      {
        name: "Paediatrics",
        specialtyKeys: ["paediatrics", "pediatrics"],
        objectives: ["Growth & development", "Neonatology", "Common paeds infections", "Vaccination schedule"],
      },
      {
        name: "Orthopaedics, Anaesthesia, Radiology, Psychiatry, Dermatology",
        specialtyKeys: ["orthopaedics", "anaesthesia", "radiology", "psychiatry", "dermatology"],
        objectives: ["Fracture management", "Pre-op assessment", "Common imaging interpretation", "Common psych presentations"],
      },
    ],
  },
  {
    year: 5,
    label: "Year 5 — Internship",
    phase: "Compulsory Rotating Medical Internship",
    blurb: "Real responsibility under supervision. Rotate through every major department.",
    subjects: [
      {
        name: "Internal Medicine Rotation",
        specialtyKeys: ["medicine", "cardiology", "respiratory", "neurology"],
        objectives: ["Manage wards independently", "Acute admissions", "ICU exposure", "Discharge planning"],
      },
      {
        name: "Surgery Rotation",
        specialtyKeys: ["general_surgery", "surgery", "orthopaedics"],
        objectives: ["OT assistance", "Post-op care", "Emergency surgical calls", "Wound care"],
      },
      {
        name: "Casualty / Emergency",
        specialtyKeys: ["emergency", "emergency_department"],
        objectives: ["Triage", "ACLS & ATLS", "Resus team leader", "Disposition decisions"],
      },
      {
        name: "OBG, Paediatrics & Community Postings",
        specialtyKeys: ["obgyn", "paediatrics", "community"],
        objectives: ["Conduct normal deliveries", "Newborn care", "Immunisation drives", "PHC management"],
      },
    ],
  },
];

export function yearByNumber(n: number | null | undefined): CurriculumYear {
  const yr = MBBS_CURRICULUM.find((y) => y.year === n) ?? MBBS_CURRICULUM[0];
  return yr;
}

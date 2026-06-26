
-- ============================================================
-- 1. Investigations catalog (master list)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.investigations_catalog (
  slug text PRIMARY KEY,
  name text NOT NULL,
  category text NOT NULL,
  description text NOT NULL,
  est_minutes int NOT NULL DEFAULT 30,
  cost_inr int NOT NULL DEFAULT 200,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.investigations_catalog TO authenticated;
GRANT SELECT ON public.investigations_catalog TO anon;
GRANT ALL ON public.investigations_catalog TO service_role;

ALTER TABLE public.investigations_catalog ENABLE ROW LEVEL SECURITY;

CREATE POLICY "catalog readable by all signed-in users"
  ON public.investigations_catalog FOR SELECT
  TO authenticated USING (true);

CREATE POLICY "catalog readable by anon"
  ON public.investigations_catalog FOR SELECT
  TO anon USING (true);

-- Seed
INSERT INTO public.investigations_catalog (slug, name, category, description, est_minutes, cost_inr) VALUES
('cbc','Complete Blood Count','Hematology','Hemoglobin, WBC differential, platelets.',30,200),
('electrolytes','Serum Electrolytes (Na/K/Cl)','Biochemistry','Sodium, potassium, chloride.',30,250),
('rft','Renal Function Test','Biochemistry','Urea, creatinine, eGFR.',45,300),
('lft','Liver Function Test','Biochemistry','AST, ALT, bilirubin, ALP, albumin.',45,350),
('troponin','Troponin I/T','Cardiac','High-sensitivity cardiac troponin for myocardial injury.',45,800),
('crp','C-Reactive Protein','Inflammation','Acute-phase reactant for infection or inflammation.',45,400),
('esr','ESR','Inflammation','Erythrocyte sedimentation rate.',60,200),
('rbs','Random Blood Sugar','Biochemistry','Point-of-care glucose.',5,80),
('hba1c','HbA1c','Endocrine','3-month average glycaemic control.',60,500),
('abg','Arterial Blood Gas','Biochemistry','pH, pO2, pCO2, HCO3, lactate.',15,600),
('coag','Coagulation Profile (PT/INR/aPTT)','Hematology','Clotting screen.',60,500),
('ddimer','D-Dimer','Hematology','Fibrin degradation product for VTE rule-out.',60,700),
('lactate','Serum Lactate','Biochemistry','Tissue perfusion marker.',15,300),
('lipid','Lipid Profile','Biochemistry','Total cholesterol, LDL, HDL, triglycerides.',60,400),
('tft','Thyroid Function (TSH/T3/T4)','Endocrine','Thyroid axis.',120,600),
('urinalysis','Urinalysis','Microbiology','Dipstick + microscopy.',15,150),
('urineculture','Urine Culture & Sensitivity','Microbiology','Urine MC&S.',2880,500),
('ecg','12-Lead ECG','Cardiac','Resting electrocardiogram.',5,200),
('echo','Echocardiogram (TTE)','Cardiac','Trans-thoracic echo: function and structure.',60,2000),
('holter','Holter Monitor','Cardiac','24-hour ambulatory ECG.',1440,1500),
('cxr','Chest X-Ray','Radiology','PA chest film.',20,400),
('ctthorax','CT Thorax (with contrast)','Radiology','High-resolution thoracic CT.',45,4500),
('pef','Peak Expiratory Flow','Respiratory','Bedside PEF meter.',5,100),
('pft','Pulmonary Function Test','Respiratory','Spirometry + flow-volume loops.',60,1200),
('sputumcs','Sputum Culture & Sensitivity','Microbiology','Sputum MC&S.',2880,500),
('usgabd','USG Abdomen','Radiology','Bedside abdominal ultrasound.',30,1000),
('ctabd','CT Abdomen/Pelvis','Radiology','Contrast CT of abdomen and pelvis.',60,5000),
('egd','Upper GI Endoscopy (EGD)','Procedure','Diagnostic OGD.',120,4000),
('colonoscopy','Colonoscopy','Procedure','Lower GI endoscopy.',180,5000),
('amylase','Serum Amylase / Lipase','Biochemistry','Pancreatic enzymes.',45,400),
('ctbrain','CT Brain (non-contrast)','Radiology','Plain CT head — bleed/infarct rule-out.',30,3500),
('mribrain','MRI Brain','Radiology','MRI head with DWI.',90,7500),
('lp','Lumbar Puncture (CSF analysis)','Procedure','CSF cytology, biochem, culture.',120,1500),
('eeg','EEG','Neurology','Surface electroencephalogram.',60,2500),
('bloodculture','Blood Cultures (×2)','Microbiology','Aerobic + anaerobic, 2 sets.',2880,800),
('malaria','Malaria Smear / RDT','Microbiology','Thick & thin film + rapid test.',30,200),
('dengue','Dengue NS1 + IgM/IgG','Microbiology','Dengue panel.',60,700),
('widal','Widal Test','Microbiology','Typhoid agglutinins.',60,250),
('hiv','HIV Rapid Test','Microbiology','HIV 1/2 antibody rapid.',30,300),
('genexpert','Sputum GeneXpert MTB/RIF','Microbiology','Molecular test for M. tuberculosis DNA and rifampicin resistance.',120,1500)
ON CONFLICT (slug) DO NOTHING;

-- ============================================================
-- 2. Exam findings catalog (fixed taxonomy)
-- ============================================================
CREATE TABLE IF NOT EXISTS public.exam_findings_catalog (
  slug text PRIMARY KEY,
  system text NOT NULL,
  sub_exam text NOT NULL,
  technique text NOT NULL,
  duration_minutes int NOT NULL DEFAULT 1,
  sort_order int NOT NULL DEFAULT 0
);

GRANT SELECT ON public.exam_findings_catalog TO authenticated;
GRANT SELECT ON public.exam_findings_catalog TO anon;
GRANT ALL ON public.exam_findings_catalog TO service_role;

ALTER TABLE public.exam_findings_catalog ENABLE ROW LEVEL SECURITY;

CREATE POLICY "exam catalog readable by all signed-in"
  ON public.exam_findings_catalog FOR SELECT TO authenticated USING (true);
CREATE POLICY "exam catalog readable by anon"
  ON public.exam_findings_catalog FOR SELECT TO anon USING (true);

INSERT INTO public.exam_findings_catalog (slug, system, sub_exam, technique, duration_minutes, sort_order) VALUES
('gen_appearance','General','Appearance & Distress','INSPECTION',1,1),
('gen_skin','General','Skin Color & Turgor','INSPECTION',1,2),
('gen_extremities','General','Extremities (Edema/Club)','INSPECTION',1,3),
('gen_hydration','General','Hydration State','INSPECTION',1,4),
('cvs_inspection','Cardiovascular','Inspection (Chest Scars)','INSPECTION',1,1),
('cvs_apex','Cardiovascular','Palpation (Apex Beat)','PALPATION',1,2),
('cvs_auscult','Cardiovascular','Cardiac Auscultation','AUSCULTATION',2,3),
('cvs_jvp','Cardiovascular','JVP & Pulses','PALPATION',1,4),
('resp_inspection','Respiratory','Inspection (Accessory Muscle)','INSPECTION',1,1),
('resp_palp','Respiratory','Palpation (Chest Expansion)','PALPATION',1,2),
('resp_perc','Respiratory','Lung Percussion','PERCUSSION',2,3),
('resp_auscult','Respiratory','Lung Auscultation','AUSCULTATION',2,4),
('gi_inspection','Gastrointestinal','Abdominal Inspection','INSPECTION',1,1),
('gi_palp','Gastrointestinal','Palpation','PALPATION',1,2),
('gi_perc','Gastrointestinal','Percussion','PERCUSSION',2,3),
('gi_auscult','Gastrointestinal','Auscultation','AUSCULTATION',2,4),
('neuro_gcs','Neurological','Mental Status (GCS)','INSPECTION',1,1),
('neuro_cn','Neurological','Cranial Nerves (CN II–XII)','INSPECTION',1,2),
('neuro_motor','Neurological','Motor Power & Reflexes','PALPATION',1,3),
('neuro_sensory','Neurological','Sensory Assessment','PALPATION',1,4),
('neuro_coord','Neurological','Coordination & Gait','INSPECTION',1,5)
ON CONFLICT (slug) DO NOTHING;

-- ============================================================
-- 3. Extend case_attempts
-- ============================================================
ALTER TABLE public.case_attempts
  ADD COLUMN IF NOT EXISTS action_log jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS outcome text,
  ADD COLUMN IF NOT EXISTS stage_reached text,
  ADD COLUMN IF NOT EXISTS grade text,
  ADD COLUMN IF NOT EXISTS disposition text,
  ADD COLUMN IF NOT EXISTS time_used_minutes int NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS complications text[] NOT NULL DEFAULT ARRAY[]::text[],
  ADD COLUMN IF NOT EXISTS score_breakdown jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS surgical_referral jsonb,
  ADD COLUMN IF NOT EXISTS evidence_map jsonb NOT NULL DEFAULT '{}'::jsonb;

-- ============================================================
-- 4. Progression on every mode's case table
-- ============================================================
ALTER TABLE public.ward_cases    ADD COLUMN IF NOT EXISTS progression jsonb;
ALTER TABLE public.ed_cases      ADD COLUMN IF NOT EXISTS progression jsonb;
ALTER TABLE public.night_cases   ADD COLUMN IF NOT EXISTS progression jsonb;
ALTER TABLE public.endless_cases ADD COLUMN IF NOT EXISTS progression jsonb;

-- ============================================================
-- 5. Extend complete_case_attempt
-- ============================================================
CREATE OR REPLACE FUNCTION public.complete_case_attempt(
  _attempt_id uuid,
  _diagnosis text,
  _correct boolean,
  _accuracy integer,
  _xp integer,
  _score integer,
  _feedback text,
  _treatments text[],
  _investigations text[],
  _findings text[],
  _differential text[],
  _transcript jsonb,
  _specialty text,
  _action_log jsonb DEFAULT '[]'::jsonb,
  _outcome text DEFAULT NULL,
  _stage_reached text DEFAULT NULL,
  _grade text DEFAULT NULL,
  _disposition text DEFAULT NULL,
  _time_used_minutes int DEFAULT 0,
  _complications text[] DEFAULT ARRAY[]::text[],
  _score_breakdown jsonb DEFAULT '{}'::jsonb,
  _surgical_referral jsonb DEFAULT NULL,
  _evidence_map jsonb DEFAULT '{}'::jsonb
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  _user uuid;
BEGIN
  SELECT user_id INTO _user FROM public.case_attempts WHERE id = _attempt_id;
  IF _user IS NULL THEN RAISE EXCEPTION 'Attempt not found'; END IF;
  IF _user <> auth.uid() THEN RAISE EXCEPTION 'Forbidden'; END IF;

  UPDATE public.case_attempts SET
    status = 'completed',
    diagnosis_submitted = _diagnosis,
    diagnosis_correct = _correct,
    accuracy_percent = _accuracy,
    xp_awarded = _xp,
    score = _score,
    consultant_feedback = _feedback,
    treatments_given = _treatments,
    investigations_ordered = _investigations,
    findings_revealed = _findings,
    differential_submitted = _differential,
    interview_transcript = _transcript,
    action_log = _action_log,
    outcome = _outcome,
    stage_reached = _stage_reached,
    grade = _grade,
    disposition = _disposition,
    time_used_minutes = _time_used_minutes,
    complications = _complications,
    score_breakdown = _score_breakdown,
    surgical_referral = _surgical_referral,
    evidence_map = _evidence_map,
    completed_at = now()
  WHERE id = _attempt_id;

  INSERT INTO public.user_stats (user_id, cases_completed, cases_correct, patients_saved, patients_lost)
  VALUES (_user, 1, CASE WHEN _correct THEN 1 ELSE 0 END,
                   CASE WHEN _outcome <> 'deceased' THEN 1 ELSE 0 END,
                   CASE WHEN _outcome = 'deceased' THEN 1 ELSE 0 END)
  ON CONFLICT (user_id) DO UPDATE SET
    cases_completed = public.user_stats.cases_completed + 1,
    cases_correct = public.user_stats.cases_correct + CASE WHEN _correct THEN 1 ELSE 0 END,
    patients_saved = public.user_stats.patients_saved + CASE WHEN _outcome <> 'deceased' THEN 1 ELSE 0 END,
    patients_lost = public.user_stats.patients_lost + CASE WHEN _outcome = 'deceased' THEN 1 ELSE 0 END,
    updated_at = now();

  UPDATE public.profiles SET xp = COALESCE(xp, 0) + _xp, updated_at = now() WHERE id = _user;

  INSERT INTO public.competencies (user_id, specialty, xp, level)
  VALUES (_user, _specialty, _xp, GREATEST(1, _xp / 100))
  ON CONFLICT (user_id, specialty) DO UPDATE SET
    xp = public.competencies.xp + _xp,
    level = GREATEST(public.competencies.level, (public.competencies.xp + _xp) / 100),
    updated_at = now();
END;
$function$;

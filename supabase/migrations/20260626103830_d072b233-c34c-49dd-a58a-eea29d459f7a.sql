-- ============================================================
-- ENUMS
-- ============================================================
CREATE TYPE public.difficulty AS ENUM ('easy', 'moderate', 'hard', 'expert');
CREATE TYPE public.specialty AS ENUM (
  'cardiology', 'respiratory', 'gastrointestinal',
  'neurology', 'endocrinology', 'general', 'emergency'
);

-- ============================================================
-- diseases
-- ============================================================
CREATE TABLE public.diseases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  specialty public.specialty NOT NULL,
  icd10 text,
  one_liner text NOT NULL,
  teaching_points text[] NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.diseases TO anon, authenticated;
GRANT ALL ON public.diseases TO service_role;
ALTER TABLE public.diseases ENABLE ROW LEVEL SECURITY;
CREATE POLICY diseases_public_read ON public.diseases FOR SELECT TO anon, authenticated USING (true);
CREATE TRIGGER diseases_updated_at BEFORE UPDATE ON public.diseases
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ============================================================
-- cases
-- ============================================================
CREATE TABLE public.cases (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  disease_id uuid NOT NULL REFERENCES public.diseases(id) ON DELETE CASCADE,
  patient_name text NOT NULL,
  age int NOT NULL CHECK (age >= 0 AND age <= 120),
  sex text NOT NULL CHECK (sex IN ('M','F','X')),
  portrait_seed text NOT NULL,
  chief_complaint text NOT NULL,
  history_summary text NOT NULL,
  risk_factors text[] NOT NULL DEFAULT '{}',
  comorbidities text[] NOT NULL DEFAULT '{}',
  baseline_vitals jsonb NOT NULL,
  difficulty public.difficulty NOT NULL,
  specialty public.specialty NOT NULL,
  mode_eligibility public.game_mode[] NOT NULL DEFAULT ARRAY['student_ward'::public.game_mode],
  correct_treatments text[] NOT NULL DEFAULT '{}',
  red_herring_diagnoses text[] NOT NULL DEFAULT '{}',
  xp_reward int NOT NULL DEFAULT 50,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX cases_specialty_difficulty_idx ON public.cases (specialty, difficulty);
CREATE INDEX cases_mode_eligibility_idx ON public.cases USING gin (mode_eligibility);

GRANT SELECT ON public.cases TO anon, authenticated;
GRANT ALL ON public.cases TO service_role;
ALTER TABLE public.cases ENABLE ROW LEVEL SECURITY;
CREATE POLICY cases_public_read ON public.cases FOR SELECT TO anon, authenticated USING (true);
CREATE TRIGGER cases_updated_at BEFORE UPDATE ON public.cases
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ============================================================
-- case_findings
-- ============================================================
CREATE TABLE public.case_findings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id uuid NOT NULL REFERENCES public.cases(id) ON DELETE CASCADE,
  region text NOT NULL,
  finding text NOT NULL,
  abnormal boolean NOT NULL DEFAULT false,
  sort_order int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX case_findings_case_idx ON public.case_findings (case_id);
GRANT SELECT ON public.case_findings TO anon, authenticated;
GRANT ALL ON public.case_findings TO service_role;
ALTER TABLE public.case_findings ENABLE ROW LEVEL SECURITY;
CREATE POLICY case_findings_public_read ON public.case_findings FOR SELECT TO anon, authenticated USING (true);

-- ============================================================
-- case_investigations
-- ============================================================
CREATE TABLE public.case_investigations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id uuid NOT NULL REFERENCES public.cases(id) ON DELETE CASCADE,
  category text NOT NULL,
  name text NOT NULL,
  result text NOT NULL,
  abnormal boolean NOT NULL DEFAULT false,
  relevance text NOT NULL DEFAULT 'useful',
  turnaround_seconds int NOT NULL DEFAULT 30,
  sort_order int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX case_investigations_case_idx ON public.case_investigations (case_id);
GRANT SELECT ON public.case_investigations TO anon, authenticated;
GRANT ALL ON public.case_investigations TO service_role;
ALTER TABLE public.case_investigations ENABLE ROW LEVEL SECURITY;
CREATE POLICY case_investigations_public_read ON public.case_investigations FOR SELECT TO anon, authenticated USING (true);

-- ============================================================
-- case_dialogue_seed
-- ============================================================
CREATE TABLE public.case_dialogue_seed (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id uuid NOT NULL REFERENCES public.cases(id) ON DELETE CASCADE,
  question_pattern text NOT NULL,
  answer text NOT NULL,
  topic text NOT NULL DEFAULT 'history',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX case_dialogue_seed_case_idx ON public.case_dialogue_seed (case_id);
GRANT SELECT ON public.case_dialogue_seed TO anon, authenticated;
GRANT ALL ON public.case_dialogue_seed TO service_role;
ALTER TABLE public.case_dialogue_seed ENABLE ROW LEVEL SECURITY;
CREATE POLICY case_dialogue_seed_public_read ON public.case_dialogue_seed FOR SELECT TO anon, authenticated USING (true);

-- ============================================================
-- case_attempts
-- ============================================================
CREATE TABLE public.case_attempts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  case_id uuid NOT NULL REFERENCES public.cases(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'in_progress' CHECK (status IN ('in_progress','completed','abandoned')),
  diagnosis_submitted text,
  diagnosis_correct boolean,
  accuracy_percent int CHECK (accuracy_percent BETWEEN 0 AND 100),
  xp_awarded int NOT NULL DEFAULT 0,
  treatments_given text[] NOT NULL DEFAULT '{}',
  investigations_ordered text[] NOT NULL DEFAULT '{}',
  started_at timestamptz NOT NULL DEFAULT now(),
  completed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX case_attempts_user_idx ON public.case_attempts (user_id, started_at DESC);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.case_attempts TO authenticated;
GRANT ALL ON public.case_attempts TO service_role;
ALTER TABLE public.case_attempts ENABLE ROW LEVEL SECURITY;
CREATE POLICY case_attempts_select_own ON public.case_attempts FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY case_attempts_insert_own ON public.case_attempts FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY case_attempts_update_own ON public.case_attempts FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY case_attempts_delete_own ON public.case_attempts FOR DELETE TO authenticated USING (auth.uid() = user_id);
CREATE TRIGGER case_attempts_updated_at BEFORE UPDATE ON public.case_attempts
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ============================================================
-- SEED DATA — 15 starter cases
-- ============================================================

-- Diseases
INSERT INTO public.diseases (slug, name, specialty, icd10, one_liner, teaching_points) VALUES
  ('stemi','ST-Elevation Myocardial Infarction','cardiology','I21.3','Complete coronary occlusion causing transmural ischemia.',
   ARRAY['Time-to-PCI is the single biggest determinant of outcome.','Dual antiplatelet + anticoagulation before transfer.','Posterior MI hides in V1–V3 as ST depression.']),
  ('unstable-angina','Unstable Angina','cardiology','I20.0','Cardiac ischemia at rest without troponin rise.',
   ARRAY['Negative troponin does not exclude ACS in early presentations.','TIMI / GRACE scores guide invasive vs. conservative strategy.']),
  ('af-rvr','Atrial Fibrillation with RVR','cardiology','I48.91','Irregularly irregular tachyarrhythmia, often hemodynamically borderline.',
   ARRAY['Rate vs. rhythm depends on stability and duration.','Anticoagulate per CHA2DS2-VASc before cardioversion if >48h.']),
  ('cap','Community-Acquired Pneumonia','respiratory','J18.9','Alveolar infection acquired outside hospital.',
   ARRAY['CURB-65 guides admission.','Atypicals need macrolide or fluoroquinolone coverage.']),
  ('asthma-exac','Acute Asthma Exacerbation','respiratory','J45.901','Reversible bronchoconstriction with hypoxia and air trapping.',
   ARRAY['Silent chest is a pre-arrest sign.','Steroids early, magnesium for severe cases.']),
  ('pe','Pulmonary Embolism','respiratory','I26.99','Thrombus lodged in pulmonary vasculature causing V/Q mismatch.',
   ARRAY['Wells score + D-dimer triages risk.','CTPA is definitive; anticoagulate before confirmation if high probability.']),
  ('ugib','Upper GI Bleed','gastrointestinal','K92.2','Hemorrhage proximal to ligament of Treitz.',
   ARRAY['Glasgow-Blatchford >0 needs admission.','PPI + endoscopy within 24h; octreotide if variceal suspected.']),
  ('pancreatitis','Acute Pancreatitis','gastrointestinal','K85.9','Auto-digestive inflammation of the pancreas.',
   ARRAY['Diagnosis: 2 of 3 — pain, lipase >3× ULN, imaging.','Aggressive fluids; gallstones and alcohol are the top causes.']),
  ('stroke-ischemic','Acute Ischemic Stroke','neurology','I63.9','Sudden neurologic deficit from cerebral arterial occlusion.',
   ARRAY['Time-last-known-well drives tPA window (4.5h).','NIHSS quantifies severity; CT excludes bleed before thrombolysis.']),
  ('status-epilepticus','Status Epilepticus','neurology','G41.9','Seizure >5 min or recurrent without recovery between.',
   ARRAY['First-line: IV lorazepam.','Second-line: levetiracetam, fosphenytoin, or valproate.']),
  ('dka','Diabetic Ketoacidosis','endocrinology','E10.10','Insulin deficiency with hyperglycemia, ketosis, anion-gap acidosis.',
   ARRAY['Fluids first, then potassium-aware insulin.','Bicarbonate only if pH <6.9 — controversial.']),
  ('thyroid-storm','Thyroid Storm','endocrinology','E05.5','Life-threatening hyperthyroidism with multi-organ decompensation.',
   ARRAY['Beta-blocker first, then PTU, then iodine 1h later.','Steroids for adrenal protection.']),
  ('sepsis','Sepsis','general','A41.9','Life-threatening organ dysfunction from dysregulated host response to infection.',
   ARRAY['1-hour bundle: lactate, cultures, antibiotics, fluids, vasopressors.','qSOFA ≥2 flags risk.']),
  ('appendicitis','Acute Appendicitis','general','K35.80','Obstructive inflammation of the vermiform appendix.',
   ARRAY['Migratory RLQ pain + leukocytosis is classic.','CT confirms; antibiotics or surgery depending on local protocol.']),
  ('addisonian-crisis','Addisonian Crisis','endocrinology','E27.2','Acute adrenal insufficiency with hypotension and electrolyte derangement.',
   ARRAY['Hyponatremia + hyperkalemia + hypoglycemia triad.','IV hydrocortisone before diagnostic workup.']);

-- Cases
INSERT INTO public.cases (slug, disease_id, patient_name, age, sex, portrait_seed, chief_complaint, history_summary, risk_factors, comorbidities, baseline_vitals, difficulty, specialty, mode_eligibility, correct_treatments, red_herring_diagnoses, xp_reward) VALUES
  ('stemi-001', (SELECT id FROM public.diseases WHERE slug='stemi'),
    'Robert Miller', 62, 'M', 'robert-miller-62',
    'Crushing central chest pain radiating to left arm for 45 minutes.',
    '62-year-old smoker with hypertension presents with sudden-onset crushing retrosternal chest pain radiating to the left arm and jaw, associated with diaphoresis and nausea. Pain began at rest 45 minutes ago and is unrelieved by rest.',
    ARRAY['Smoker (30 pack-years)','Hypertension','Hyperlipidemia','Family history of MI'],
    ARRAY['Essential hypertension','Hyperlipidemia'],
    '{"temp_c":36.8,"hr":102,"bp_sys":148,"bp_dia":92,"spo2":94,"rr":22}'::jsonb,
    'moderate','cardiology', ARRAY['student_ward'::public.game_mode,'emergency_department'::public.game_mode],
    ARRAY['Aspirin 300mg PO','Clopidogrel 600mg PO','LMWH','Primary PCI activation','Oxygen if SpO2 <90%'],
    ARRAY['Aortic dissection','Pulmonary embolism','GERD'],
    80),
  ('unstable-angina-001', (SELECT id FROM public.diseases WHERE slug='unstable-angina'),
    'Patricia Hall', 58, 'F', 'patricia-hall-58',
    'Recurrent chest tightness at rest over 2 days.',
    '58-year-old woman with diabetes and hypertension reports intermittent retrosternal chest tightness over 48 hours, now occurring at rest, lasting 5–10 minutes, relieved by sitting still.',
    ARRAY['Type 2 diabetes','Hypertension','Postmenopausal'],
    ARRAY['Type 2 diabetes mellitus','Hypertension'],
    '{"temp_c":36.6,"hr":88,"bp_sys":138,"bp_dia":84,"spo2":98,"rr":16}'::jsonb,
    'moderate','cardiology', ARRAY['student_ward'::public.game_mode,'emergency_department'::public.game_mode],
    ARRAY['Aspirin 300mg','Sublingual nitroglycerin','Atorvastatin','Beta-blocker','Cardiology consult'],
    ARRAY['Anxiety','Costochondritis','GERD'],
    65),
  ('af-rvr-001', (SELECT id FROM public.diseases WHERE slug='af-rvr'),
    'Margaret Chen', 71, 'F', 'margaret-chen-71',
    'Palpitations and lightheadedness since this morning.',
    '71-year-old with hypertension presents with sudden palpitations, dyspnea, and lightheadedness for 6 hours. No chest pain. No prior arrhythmia.',
    ARRAY['Hypertension','Age >65'],
    ARRAY['Hypertension'],
    '{"temp_c":36.7,"hr":146,"bp_sys":118,"bp_dia":74,"spo2":96,"rr":20}'::jsonb,
    'hard','cardiology', ARRAY['emergency_department'::public.game_mode],
    ARRAY['IV metoprolol or diltiazem','Anticoagulation per CHA2DS2-VASc','TSH and electrolytes','Synchronized cardioversion if unstable'],
    ARRAY['Sinus tachycardia','SVT','Thyrotoxicosis'],
    90),
  ('cap-001', (SELECT id FROM public.diseases WHERE slug='cap'),
    'James Okafor', 54, 'M', 'james-okafor-54',
    'Productive cough and fever for 4 days.',
    '54-year-old man with mild COPD reports 4 days of productive cough with rust-colored sputum, fevers to 39°C, and pleuritic right-sided chest pain. Increased dyspnea on exertion.',
    ARRAY['Smoker','COPD'],
    ARRAY['COPD'],
    '{"temp_c":38.9,"hr":108,"bp_sys":124,"bp_dia":78,"spo2":92,"rr":24}'::jsonb,
    'easy','respiratory', ARRAY['student_ward'::public.game_mode,'emergency_department'::public.game_mode],
    ARRAY['IV ceftriaxone','PO azithromycin','IV fluids','Oxygen titration','Antipyretic'],
    ARRAY['Pulmonary embolism','Acute bronchitis','TB'],
    60),
  ('asthma-exac-001', (SELECT id FROM public.diseases WHERE slug='asthma-exac'),
    'Elena Rostova', 28, 'F', 'elena-rostova-28',
    'Severe shortness of breath, cannot complete sentences.',
    '28-year-old asthmatic with recent URTI presents with acute severe dyspnea, expiratory wheeze, and inability to complete full sentences. Used albuterol inhaler 6 times in last hour with minimal relief.',
    ARRAY['Atopy','Recent viral URTI','Allergic rhinitis'],
    ARRAY['Asthma','Allergic rhinitis'],
    '{"temp_c":37.1,"hr":128,"bp_sys":142,"bp_dia":88,"spo2":87,"rr":32}'::jsonb,
    'hard','respiratory', ARRAY['emergency_department'::public.game_mode],
    ARRAY['High-flow oxygen','Nebulized salbutamol + ipratropium','IV hydrocortisone 100mg','IV magnesium sulfate 2g','Prepare intubation kit'],
    ARRAY['Anaphylaxis','Pulmonary embolism','Tension pneumothorax'],
    95),
  ('pe-001', (SELECT id FROM public.diseases WHERE slug='pe'),
    'David Klein', 47, 'M', 'david-klein-47',
    'Sudden right-sided chest pain and breathlessness.',
    '47-year-old man 3 days post long-haul flight with sudden pleuritic right chest pain and dyspnea. No fever. Mild calf tenderness.',
    ARRAY['Recent immobilization (long flight)','Obesity'],
    ARRAY['Obesity'],
    '{"temp_c":37.0,"hr":118,"bp_sys":126,"bp_dia":78,"spo2":91,"rr":26}'::jsonb,
    'hard','respiratory', ARRAY['emergency_department'::public.game_mode],
    ARRAY['Oxygen','Therapeutic LMWH','CTPA','Wells score documentation','Admit for observation'],
    ARRAY['Pneumonia','Musculoskeletal pain','Anxiety'],
    90),
  ('ugib-001', (SELECT id FROM public.diseases WHERE slug='ugib'),
    'Frank Delgado', 66, 'M', 'frank-delgado-66',
    'Vomiting blood since this morning.',
    '66-year-old with known alcohol use disorder presents with two episodes of hematemesis and dark, tarry stools. Reports epigastric pain and dizziness on standing.',
    ARRAY['Alcohol use disorder','Chronic NSAID use'],
    ARRAY['Cirrhosis (suspected)','Alcohol use disorder'],
    '{"temp_c":36.5,"hr":118,"bp_sys":98,"bp_dia":62,"spo2":97,"rr":20}'::jsonb,
    'hard','gastrointestinal', ARRAY['emergency_department'::public.game_mode],
    ARRAY['Large-bore IV access x2','Crystalloid resuscitation','IV pantoprazole','Octreotide infusion','Urgent endoscopy','Type and crossmatch'],
    ARRAY['Mallory-Weiss tear','Gastritis','Lower GI bleed'],
    95),
  ('pancreatitis-001', (SELECT id FROM public.diseases WHERE slug='pancreatitis'),
    'Sofia Bianchi', 44, 'F', 'sofia-bianchi-44',
    'Severe epigastric pain radiating to the back, with vomiting.',
    '44-year-old woman with known gallstones presents with sudden severe epigastric pain radiating to the back, worse on lying flat, with multiple episodes of vomiting.',
    ARRAY['Gallstones','High BMI'],
    ARRAY['Cholelithiasis'],
    '{"temp_c":37.8,"hr":106,"bp_sys":128,"bp_dia":80,"spo2":97,"rr":20}'::jsonb,
    'moderate','gastrointestinal', ARRAY['student_ward'::public.game_mode,'emergency_department'::public.game_mode],
    ARRAY['Aggressive IV crystalloid','IV analgesia (morphine or fentanyl)','Antiemetic','NPO','Abdominal ultrasound'],
    ARRAY['Perforated ulcer','MI (inferior)','Cholangitis'],
    75),
  ('stroke-001', (SELECT id FROM public.diseases WHERE slug='stroke-ischemic'),
    'Marcus Vance', 68, 'M', 'marcus-vance-68',
    'Sudden left-sided weakness and slurred speech, onset 90 minutes ago.',
    '68-year-old man with atrial fibrillation (off anticoagulation) developed sudden left arm and leg weakness with facial droop and dysarthria 90 minutes ago. Last known well clearly documented.',
    ARRAY['Atrial fibrillation','Hypertension','Non-adherence to anticoagulation'],
    ARRAY['Atrial fibrillation','Hypertension'],
    '{"temp_c":36.9,"hr":92,"bp_sys":188,"bp_dia":106,"spo2":98,"rr":18}'::jsonb,
    'hard','neurology', ARRAY['emergency_department'::public.game_mode],
    ARRAY['Stat non-contrast CT head','NIHSS scoring','IV alteplase if no contraindication','Permissive hypertension','Neurology / stroke team activation'],
    ARRAY['Hypoglycemia','Migraine with aura','Bell''s palsy'],
    100),
  ('status-epi-001', (SELECT id FROM public.diseases WHERE slug='status-epilepticus'),
    'Aiden Park', 22, 'M', 'aiden-park-22',
    'Continuous tonic-clonic seizures for 8 minutes.',
    '22-year-old with known epilepsy brought in by EMS in active generalized tonic-clonic seizure ongoing for 8 minutes. Missed last two doses of levetiracetam.',
    ARRAY['Known epilepsy','Medication non-adherence'],
    ARRAY['Epilepsy'],
    '{"temp_c":37.4,"hr":124,"bp_sys":156,"bp_dia":92,"spo2":89,"rr":28}'::jsonb,
    'expert','neurology', ARRAY['emergency_department'::public.game_mode],
    ARRAY['IV lorazepam 4mg','IV levetiracetam loading dose','Check glucose','Airway protection','EEG if not resolving'],
    ARRAY['Pseudoseizure','Hypoglycemia','Drug overdose'],
    110),
  ('dka-001', (SELECT id FROM public.diseases WHERE slug='dka'),
    'Hannah Levy', 19, 'F', 'hannah-levy-19',
    'Three days of vomiting, polyuria, and increasing drowsiness.',
    '19-year-old with type 1 diabetes ran out of insulin 3 days ago. Presents with Kussmaul breathing, fruity breath, severe dehydration, and altered mental status.',
    ARRAY['Type 1 diabetes','Insulin omission'],
    ARRAY['Type 1 diabetes mellitus'],
    '{"temp_c":36.4,"hr":124,"bp_sys":98,"bp_dia":62,"spo2":98,"rr":30}'::jsonb,
    'hard','endocrinology', ARRAY['emergency_department'::public.game_mode],
    ARRAY['IV 0.9% NaCl resuscitation','IV regular insulin infusion','Potassium replacement','VBG and electrolyte monitoring','Treat precipitant'],
    ARRAY['Salicylate toxicity','Sepsis','Hyperosmolar state'],
    95),
  ('thyroid-storm-001', (SELECT id FROM public.diseases WHERE slug='thyroid-storm'),
    'Olivia Brennan', 36, 'F', 'olivia-brennan-36',
    'Fever, tremor, agitation, and palpitations.',
    '36-year-old with untreated Graves disease presents with high fever, severe tremor, agitation, tachycardia, and recent diarrhea following a viral illness.',
    ARRAY['Graves disease','Recent infection','Medication non-adherence'],
    ARRAY['Graves disease'],
    '{"temp_c":39.6,"hr":148,"bp_sys":156,"bp_dia":88,"spo2":97,"rr":24}'::jsonb,
    'expert','endocrinology', ARRAY['emergency_department'::public.game_mode],
    ARRAY['IV propranolol','PO propylthiouracil (PTU)','Lugol''s iodine 1 hour after PTU','IV hydrocortisone','Active cooling','Treat precipitant'],
    ARRAY['Sepsis','Sympathomimetic toxicity','Serotonin syndrome'],
    115),
  ('sepsis-001', (SELECT id FROM public.diseases WHERE slug='sepsis'),
    'Nandini Dubey', 74, 'F', 'nandini-dubey-74',
    'Fever, confusion, and low blood pressure from a UTI.',
    '74-year-old nursing home resident with worsening confusion, fever, and dysuria over 24 hours. Hypotensive on arrival, mottled extremities, lactate elevated.',
    ARRAY['Indwelling urinary catheter','Age','Nursing home resident'],
    ARRAY['Dementia','Type 2 diabetes'],
    '{"temp_c":38.6,"hr":126,"bp_sys":88,"bp_dia":54,"spo2":94,"rr":26}'::jsonb,
    'hard','general', ARRAY['emergency_department'::public.game_mode,'night_shift'::public.game_mode],
    ARRAY['Blood cultures x2','Serum lactate','Broad-spectrum IV antibiotics within 1h','30 mL/kg crystalloid','Vasopressor if MAP <65 after fluids','Source control'],
    ARRAY['Heart failure','Hypovolemia','Adrenal crisis'],
    95),
  ('appendicitis-001', (SELECT id FROM public.diseases WHERE slug='appendicitis'),
    'Kiran Kapoor', 24, 'F', 'kiran-kapoor-24',
    'Periumbilical pain that migrated to the right lower quadrant.',
    '24-year-old with 18 hours of periumbilical pain now localized to the right lower quadrant, with anorexia, nausea, and a single episode of vomiting. Pain worse on movement.',
    ARRAY['None significant'],
    ARRAY[]::text[],
    '{"temp_c":37.6,"hr":94,"bp_sys":122,"bp_dia":76,"spo2":99,"rr":18}'::jsonb,
    'easy','general', ARRAY['student_ward'::public.game_mode,'emergency_department'::public.game_mode],
    ARRAY['NPO','IV fluids','IV analgesia','IV antibiotics','Surgical consult for appendicectomy'],
    ARRAY['Ovarian torsion','Mesenteric adenitis','Ectopic pregnancy'],
    65),
  ('addison-001', (SELECT id FROM public.diseases WHERE slug='addisonian-crisis'),
    'Bhairavi Pandey', 41, 'F', 'bhairavi-pandey-41',
    'Severe fatigue, vomiting, and lightheadedness for 48 hours.',
    '41-year-old with known primary adrenal insufficiency missed her hydrocortisone doses during a viral illness. Presents profoundly hypotensive with hyperpigmentation, hyponatremia, and hyperkalemia.',
    ARRAY['Known Addison''s disease','Recent viral illness','Steroid non-adherence'],
    ARRAY['Primary adrenal insufficiency','Autoimmune thyroiditis'],
    '{"temp_c":37.2,"hr":118,"bp_sys":86,"bp_dia":54,"spo2":98,"rr":22}'::jsonb,
    'hard','endocrinology', ARRAY['student_ward'::public.game_mode,'emergency_department'::public.game_mode],
    ARRAY['IV hydrocortisone 100mg stat','Aggressive IV 0.9% NaCl + dextrose','Correct hyperkalemia','Identify and treat precipitant','Endocrine consult'],
    ARRAY['Sepsis','Gastroenteritis','Hypovolemic shock'],
    90);

-- Findings, investigations, and dialogue seeds for each case
-- STEMI
INSERT INTO public.case_findings (case_id, region, finding, abnormal, sort_order) VALUES
  ((SELECT id FROM public.cases WHERE slug='stemi-001'),'general','Diaphoretic, pale, in obvious distress',true,1),
  ((SELECT id FROM public.cases WHERE slug='stemi-001'),'cardiac','S4 gallop, no murmurs',true,2),
  ((SELECT id FROM public.cases WHERE slug='stemi-001'),'respiratory','Bibasilar crackles',true,3),
  ((SELECT id FROM public.cases WHERE slug='stemi-001'),'extremities','Cool peripheries, weak radial pulses',true,4);
INSERT INTO public.case_investigations (case_id, category, name, result, abnormal, relevance, sort_order) VALUES
  ((SELECT id FROM public.cases WHERE slug='stemi-001'),'bloods','Troponin I','12.4 ng/mL (ref <0.04)',true,'critical',1),
  ((SELECT id FROM public.cases WHERE slug='stemi-001'),'imaging','12-lead ECG','3mm ST elevation in II, III, aVF; reciprocal changes in I, aVL',true,'critical',2),
  ((SELECT id FROM public.cases WHERE slug='stemi-001'),'bloods','CBC','WBC 11.2, Hb 14.1, Plt 240',false,'useful',3),
  ((SELECT id FROM public.cases WHERE slug='stemi-001'),'imaging','Portable CXR','Mild pulmonary congestion, no widened mediastinum',true,'useful',4);
INSERT INTO public.case_dialogue_seed (case_id, question_pattern, answer, topic) VALUES
  ((SELECT id FROM public.cases WHERE slug='stemi-001'),'chest pain onset','It came on suddenly while I was watching TV about 45 minutes ago. Felt like an elephant standing on my chest.','history'),
  ((SELECT id FROM public.cases WHERE slug='stemi-001'),'pain radiates','Yes, it goes down my left arm and up into my jaw.','history'),
  ((SELECT id FROM public.cases WHERE slug='stemi-001'),'smoker','I''ve smoked a pack a day since I was 20.','social');

-- Asthma exac
INSERT INTO public.case_findings (case_id, region, finding, abnormal, sort_order) VALUES
  ((SELECT id FROM public.cases WHERE slug='asthma-exac-001'),'general','Tripod position, unable to speak in full sentences',true,1),
  ((SELECT id FROM public.cases WHERE slug='asthma-exac-001'),'respiratory','Widespread expiratory wheeze, prolonged expiratory phase',true,2),
  ((SELECT id FROM public.cases WHERE slug='asthma-exac-001'),'respiratory','Accessory muscle use, intercostal recession',true,3),
  ((SELECT id FROM public.cases WHERE slug='asthma-exac-001'),'cardiac','Tachycardia, regular',true,4);
INSERT INTO public.case_investigations (case_id, category, name, result, abnormal, relevance, sort_order) VALUES
  ((SELECT id FROM public.cases WHERE slug='asthma-exac-001'),'bloods','VBG','pH 7.30, pCO2 48, HCO3 23',true,'critical',1),
  ((SELECT id FROM public.cases WHERE slug='asthma-exac-001'),'bedside','Peak flow','120 L/min (40% predicted)',true,'critical',2),
  ((SELECT id FROM public.cases WHERE slug='asthma-exac-001'),'imaging','CXR','Hyperinflation, no consolidation or pneumothorax',true,'useful',3);
INSERT INTO public.case_dialogue_seed (case_id, question_pattern, answer, topic) VALUES
  ((SELECT id FROM public.cases WHERE slug='asthma-exac-001'),'inhaler','I''ve used my blue inhaler six times in the last hour. It''s not helping.','history'),
  ((SELECT id FROM public.cases WHERE slug='asthma-exac-001'),'cold','I had a cold last week. The wheezing started two days ago.','history');

-- DKA
INSERT INTO public.case_findings (case_id, region, finding, abnormal, sort_order) VALUES
  ((SELECT id FROM public.cases WHERE slug='dka-001'),'general','Drowsy, dry mucous membranes, fruity breath odor',true,1),
  ((SELECT id FROM public.cases WHERE slug='dka-001'),'respiratory','Deep, sighing (Kussmaul) respirations',true,2),
  ((SELECT id FROM public.cases WHERE slug='dka-001'),'abdomen','Mild diffuse tenderness, no peritonism',true,3);
INSERT INTO public.case_investigations (case_id, category, name, result, abnormal, relevance, sort_order) VALUES
  ((SELECT id FROM public.cases WHERE slug='dka-001'),'bloods','Glucose','512 mg/dL',true,'critical',1),
  ((SELECT id FROM public.cases WHERE slug='dka-001'),'bloods','VBG','pH 7.08, HCO3 8, anion gap 28',true,'critical',2),
  ((SELECT id FROM public.cases WHERE slug='dka-001'),'bloods','Ketones (serum)','5.6 mmol/L',true,'critical',3),
  ((SELECT id FROM public.cases WHERE slug='dka-001'),'bloods','Potassium','5.4 mmol/L',true,'critical',4),
  ((SELECT id FROM public.cases WHERE slug='dka-001'),'bedside','Urine dip','Glucose 4+, ketones 4+',true,'useful',5);
INSERT INTO public.case_dialogue_seed (case_id, question_pattern, answer, topic) VALUES
  ((SELECT id FROM public.cases WHERE slug='dka-001'),'insulin','I ran out three days ago. I''ve been meaning to get a refill.','history');

-- Sepsis
INSERT INTO public.case_findings (case_id, region, finding, abnormal, sort_order) VALUES
  ((SELECT id FROM public.cases WHERE slug='sepsis-001'),'general','Confused, mottled lower limbs, capillary refill 5s',true,1),
  ((SELECT id FROM public.cases WHERE slug='sepsis-001'),'abdomen','Suprapubic tenderness, foul-smelling urine in catheter bag',true,2),
  ((SELECT id FROM public.cases WHERE slug='sepsis-001'),'cardiac','Tachycardia, weak peripheral pulses',true,3);
INSERT INTO public.case_investigations (case_id, category, name, result, abnormal, relevance, sort_order) VALUES
  ((SELECT id FROM public.cases WHERE slug='sepsis-001'),'bloods','Lactate','4.8 mmol/L',true,'critical',1),
  ((SELECT id FROM public.cases WHERE slug='sepsis-001'),'bloods','WBC','19.4 with left shift',true,'critical',2),
  ((SELECT id FROM public.cases WHERE slug='sepsis-001'),'bedside','Urinalysis','Leukocytes 4+, nitrites positive',true,'critical',3),
  ((SELECT id FROM public.cases WHERE slug='sepsis-001'),'bloods','Blood cultures x2','Sent — pending',false,'critical',4);
INSERT INTO public.case_dialogue_seed (case_id, question_pattern, answer, topic) VALUES
  ((SELECT id FROM public.cases WHERE slug='sepsis-001'),'how long','The carers said she''s been more confused since yesterday and stopped drinking this morning.','collateral');

-- Stroke
INSERT INTO public.case_findings (case_id, region, finding, abnormal, sort_order) VALUES
  ((SELECT id FROM public.cases WHERE slug='stroke-001'),'neuro','Left facial droop, dysarthria, NIHSS estimated 12',true,1),
  ((SELECT id FROM public.cases WHERE slug='stroke-001'),'neuro','Left arm 1/5, left leg 2/5, right side normal',true,2),
  ((SELECT id FROM public.cases WHERE slug='stroke-001'),'cardiac','Irregularly irregular rhythm',true,3);
INSERT INTO public.case_investigations (case_id, category, name, result, abnormal, relevance, sort_order) VALUES
  ((SELECT id FROM public.cases WHERE slug='stroke-001'),'imaging','Non-contrast CT head','No hemorrhage. Loss of grey-white differentiation right MCA territory.',true,'critical',1),
  ((SELECT id FROM public.cases WHERE slug='stroke-001'),'bloods','Glucose','5.8 mmol/L',false,'critical',2),
  ((SELECT id FROM public.cases WHERE slug='stroke-001'),'bloods','INR','1.1',false,'critical',3);
INSERT INTO public.case_dialogue_seed (case_id, question_pattern, answer, topic) VALUES
  ((SELECT id FROM public.cases WHERE slug='stroke-001'),'last known well','I saw him fine 90 minutes ago when he was reading the paper.','collateral');

-- Appendicitis
INSERT INTO public.case_findings (case_id, region, finding, abnormal, sort_order) VALUES
  ((SELECT id FROM public.cases WHERE slug='appendicitis-001'),'abdomen','Tenderness at McBurney''s point with rebound',true,1),
  ((SELECT id FROM public.cases WHERE slug='appendicitis-001'),'abdomen','Positive Rovsing''s sign',true,2),
  ((SELECT id FROM public.cases WHERE slug='appendicitis-001'),'general','Lying still, declines to move',true,3);
INSERT INTO public.case_investigations (case_id, category, name, result, abnormal, relevance, sort_order) VALUES
  ((SELECT id FROM public.cases WHERE slug='appendicitis-001'),'bloods','WBC','14.6 with neutrophilia',true,'critical',1),
  ((SELECT id FROM public.cases WHERE slug='appendicitis-001'),'bloods','CRP','82',true,'useful',2),
  ((SELECT id FROM public.cases WHERE slug='appendicitis-001'),'imaging','Abdominal US','Non-compressible blind-ended tubular structure, diameter 9mm',true,'critical',3),
  ((SELECT id FROM public.cases WHERE slug='appendicitis-001'),'bedside','Pregnancy test','Negative',false,'critical',4);
INSERT INTO public.case_dialogue_seed (case_id, question_pattern, answer, topic) VALUES
  ((SELECT id FROM public.cases WHERE slug='appendicitis-001'),'when start','It started around my belly button last night, but this morning it moved to my right side.','history');

-- Addisonian
INSERT INTO public.case_findings (case_id, region, finding, abnormal, sort_order) VALUES
  ((SELECT id FROM public.cases WHERE slug='addison-001'),'general','Hyperpigmented palmar creases and buccal mucosa',true,1),
  ((SELECT id FROM public.cases WHERE slug='addison-001'),'cardiac','Orthostatic hypotension, weak pulses',true,2),
  ((SELECT id FROM public.cases WHERE slug='addison-001'),'general','Profound fatigue, unable to stand',true,3);
INSERT INTO public.case_investigations (case_id, category, name, result, abnormal, relevance, sort_order) VALUES
  ((SELECT id FROM public.cases WHERE slug='addison-001'),'bloods','Sodium','124 mmol/L',true,'critical',1),
  ((SELECT id FROM public.cases WHERE slug='addison-001'),'bloods','Potassium','6.1 mmol/L',true,'critical',2),
  ((SELECT id FROM public.cases WHERE slug='addison-001'),'bloods','Glucose','3.2 mmol/L',true,'critical',3),
  ((SELECT id FROM public.cases WHERE slug='addison-001'),'bloods','Random cortisol','Sent — pending',false,'useful',4);
INSERT INTO public.case_dialogue_seed (case_id, question_pattern, answer, topic) VALUES
  ((SELECT id FROM public.cases WHERE slug='addison-001'),'steroids','I have Addison''s. I''ve been too nauseous to keep my hydrocortisone down for two days.','history');

-- Generic findings/investigations for remaining cases (lighter — Phase 3 will expand)
INSERT INTO public.case_findings (case_id, region, finding, abnormal, sort_order) VALUES
  ((SELECT id FROM public.cases WHERE slug='unstable-angina-001'),'cardiac','Normal heart sounds, no gallops',false,1),
  ((SELECT id FROM public.cases WHERE slug='unstable-angina-001'),'general','Anxious appearing, no acute distress',false,2),
  ((SELECT id FROM public.cases WHERE slug='af-rvr-001'),'cardiac','Irregularly irregular pulse, variable S1 intensity',true,1),
  ((SELECT id FROM public.cases WHERE slug='af-rvr-001'),'respiratory','Mild bibasilar crackles',true,2),
  ((SELECT id FROM public.cases WHERE slug='cap-001'),'respiratory','Bronchial breath sounds and dullness over right lower zone',true,1),
  ((SELECT id FROM public.cases WHERE slug='cap-001'),'respiratory','Crackles over right base',true,2),
  ((SELECT id FROM public.cases WHERE slug='pe-001'),'respiratory','Clear breath sounds bilaterally',false,1),
  ((SELECT id FROM public.cases WHERE slug='pe-001'),'extremities','Right calf swelling and tenderness',true,2),
  ((SELECT id FROM public.cases WHERE slug='ugib-001'),'abdomen','Epigastric tenderness, no peritonism',true,1),
  ((SELECT id FROM public.cases WHERE slug='ugib-001'),'general','Pale, diaphoretic, postural drop',true,2),
  ((SELECT id FROM public.cases WHERE slug='pancreatitis-001'),'abdomen','Severe epigastric tenderness, guarding',true,1),
  ((SELECT id FROM public.cases WHERE slug='pancreatitis-001'),'general','Lying still, knees drawn up',true,2),
  ((SELECT id FROM public.cases WHERE slug='status-epi-001'),'neuro','Generalized tonic-clonic activity, eyes deviated upward',true,1),
  ((SELECT id FROM public.cases WHERE slug='status-epi-001'),'respiratory','Bag-valve-mask in progress, SpO2 89%',true,2),
  ((SELECT id FROM public.cases WHERE slug='thyroid-storm-001'),'general','Hyperthermic, diaphoretic, fine tremor, severe agitation',true,1),
  ((SELECT id FROM public.cases WHERE slug='thyroid-storm-001'),'cardiac','Hyperdynamic precordium, exophthalmos',true,2);

INSERT INTO public.case_investigations (case_id, category, name, result, abnormal, relevance, sort_order) VALUES
  ((SELECT id FROM public.cases WHERE slug='unstable-angina-001'),'bloods','Troponin I','0.02 ng/mL (<0.04)',false,'critical',1),
  ((SELECT id FROM public.cases WHERE slug='unstable-angina-001'),'imaging','12-lead ECG','Sinus rhythm, dynamic T-wave inversion lateral leads',true,'critical',2),
  ((SELECT id FROM public.cases WHERE slug='af-rvr-001'),'imaging','12-lead ECG','Atrial fibrillation, rate 146, no acute ST changes',true,'critical',1),
  ((SELECT id FROM public.cases WHERE slug='af-rvr-001'),'bloods','TSH','0.04 mIU/L (low)',true,'useful',2),
  ((SELECT id FROM public.cases WHERE slug='cap-001'),'imaging','CXR','Right lower lobe consolidation with air bronchograms',true,'critical',1),
  ((SELECT id FROM public.cases WHERE slug='cap-001'),'bloods','WBC','17.8 with left shift',true,'critical',2),
  ((SELECT id FROM public.cases WHERE slug='pe-001'),'imaging','CTPA','Filling defect in right segmental pulmonary artery',true,'critical',1),
  ((SELECT id FROM public.cases WHERE slug='pe-001'),'bloods','D-dimer','3,240 ng/mL',true,'critical',2),
  ((SELECT id FROM public.cases WHERE slug='ugib-001'),'bloods','Hemoglobin','7.2 g/dL',true,'critical',1),
  ((SELECT id FROM public.cases WHERE slug='ugib-001'),'bloods','Urea','22 mmol/L',true,'critical',2),
  ((SELECT id FROM public.cases WHERE slug='pancreatitis-001'),'bloods','Lipase','1,840 U/L (>3× ULN)',true,'critical',1),
  ((SELECT id FROM public.cases WHERE slug='pancreatitis-001'),'imaging','Abdominal US','Gallstones present, CBD mildly dilated',true,'useful',2),
  ((SELECT id FROM public.cases WHERE slug='status-epi-001'),'bloods','Glucose','4.8 mmol/L',false,'critical',1),
  ((SELECT id FROM public.cases WHERE slug='status-epi-001'),'bloods','Levetiracetam level','2 mcg/mL (sub-therapeutic)',true,'useful',2),
  ((SELECT id FROM public.cases WHERE slug='thyroid-storm-001'),'bloods','TSH','<0.01 mIU/L',true,'critical',1),
  ((SELECT id FROM public.cases WHERE slug='thyroid-storm-001'),'bloods','Free T4','58 pmol/L (markedly elevated)',true,'critical',2);

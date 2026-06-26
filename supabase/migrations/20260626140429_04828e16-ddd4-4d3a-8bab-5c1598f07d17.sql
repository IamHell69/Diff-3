
-- Catalog: unit + display reference range
ALTER TABLE public.investigations_catalog
  ADD COLUMN IF NOT EXISTS unit text,
  ADD COLUMN IF NOT EXISTS reference_range text;

-- Backfill catalog
UPDATE public.investigations_catalog SET unit = u, reference_range = r FROM (VALUES
  ('cbc',           NULL,        'Hb 13-17 g/dL · WBC 4-11 ×10⁹/L · Plt 150-400'),
  ('coag',          NULL,        'INR 0.9-1.2 · aPTT 25-35 s'),
  ('ddimer',        'ng/mL',     '<500'),
  ('crp',           'mg/L',      '<5'),
  ('esr',           'mm/hr',     'M <15 · F <20'),
  ('electrolytes',  'mmol/L',    'Na 135-145 · K 3.5-5.0 · Cl 98-107'),
  ('rft',           NULL,        'Urea 2.5-7.5 mmol/L · Cr 60-110 µmol/L'),
  ('lft',           NULL,        'ALT 7-56 · AST 10-40 U/L · Bili <21 µmol/L'),
  ('rbs',           'mmol/L',    '3.9-7.8'),
  ('hba1c',         '%',         '<5.7 (DM ≥6.5)'),
  ('lipid',         'mmol/L',    'LDL <3.0 · HDL >1.0 · TG <1.7'),
  ('amylase',       'U/L',       '30-110'),
  ('lactate',       'mmol/L',    '0.5-2.2'),
  ('abg',           NULL,        'pH 7.35-7.45 · pCO₂ 35-45 · pO₂ 80-100 · HCO₃ 22-26'),
  ('tft',           NULL,        'TSH 0.4-4.0 mIU/L · fT4 9-25 pmol/L'),
  ('troponin',      'ng/L',      '<14 (hs-TnT)'),
  ('ecg',           NULL,        'Sinus rhythm, rate 60-100'),
  ('echo',          NULL,        'LVEF >55%, no RWMA'),
  ('holter',        NULL,        'No significant arrhythmia'),
  ('cxr',           NULL,        'Clear lung fields, normal cardiac silhouette'),
  ('ctbrain',       NULL,        'No acute haemorrhage or mass effect'),
  ('ctthorax',      NULL,        'No PE, no consolidation'),
  ('ctabd',         NULL,        'No free fluid or acute pathology'),
  ('mribrain',      NULL,        'No infarct or mass lesion'),
  ('usgabd',        NULL,        'Normal hepatobiliary and renal anatomy'),
  ('urinalysis',    NULL,        'No protein, blood, leucocytes, or nitrites'),
  ('urineculture',  NULL,        'No growth at 48 hrs'),
  ('bloodculture',  NULL,        'No growth at 5 days'),
  ('sputumcs',      NULL,        'Normal flora'),
  ('genexpert',     NULL,        'MTB not detected'),
  ('malaria',       NULL,        'Negative'),
  ('dengue',        NULL,        'NS1 negative, IgM/IgG negative'),
  ('hiv',           NULL,        'Non-reactive'),
  ('widal',         NULL,        'Titres <1:80'),
  ('pef',           'L/min',     'Predicted ±20%'),
  ('pft',           NULL,        'FEV1/FVC >0.7'),
  ('eeg',           NULL,        'Normal background, no epileptiform activity'),
  ('lp',            NULL,        'CSF clear · WBC <5 · Protein 15-45 · Glucose 2.5-4.5'),
  ('egd',           NULL,        'Normal mucosa, no lesions'),
  ('colonoscopy',   NULL,        'Normal mucosa to caecum')
) AS v(s, u, r)
WHERE slug = v.s;

-- Severity column on each mode's investigation table
ALTER TABLE public.ward_investigations    ADD COLUMN IF NOT EXISTS severity text NOT NULL DEFAULT 'normal';
ALTER TABLE public.ed_investigations      ADD COLUMN IF NOT EXISTS severity text NOT NULL DEFAULT 'normal';
ALTER TABLE public.night_investigations   ADD COLUMN IF NOT EXISTS severity text NOT NULL DEFAULT 'normal';
ALTER TABLE public.endless_investigations ADD COLUMN IF NOT EXISTS severity text NOT NULL DEFAULT 'normal';

-- Default severity from existing abnormal flag
UPDATE public.ward_investigations    SET severity = CASE WHEN abnormal THEN 'abnormal' ELSE 'normal' END WHERE severity = 'normal';
UPDATE public.ed_investigations      SET severity = CASE WHEN abnormal THEN 'abnormal' ELSE 'normal' END WHERE severity = 'normal';
UPDATE public.night_investigations   SET severity = CASE WHEN abnormal THEN 'abnormal' ELSE 'normal' END WHERE severity = 'normal';
UPDATE public.endless_investigations SET severity = CASE WHEN abnormal THEN 'abnormal' ELSE 'normal' END WHERE severity = 'normal';

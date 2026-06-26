
ALTER TABLE public.investigations_catalog ALTER COLUMN est_minutes TYPE numeric USING est_minutes::numeric;
ALTER TABLE public.investigations_catalog ALTER COLUMN est_minutes SET DEFAULT 2;

UPDATE public.investigations_catalog SET est_minutes = CASE slug
  WHEN 'cbc' THEN 1
  WHEN 'electrolytes' THEN 1
  WHEN 'rft' THEN 2
  WHEN 'lft' THEN 2
  WHEN 'troponin' THEN 3
  WHEN 'crp' THEN 2
  WHEN 'esr' THEN 2
  WHEN 'rbs' THEN 0.5
  WHEN 'hba1c' THEN 2
  WHEN 'abg' THEN 1
  WHEN 'coag' THEN 2
  WHEN 'ddimer' THEN 2
  WHEN 'lactate' THEN 2
  WHEN 'lipid' THEN 1
  WHEN 'tft' THEN 2
  WHEN 'urinalysis' THEN 0.5
  WHEN 'ecg' THEN 3
  WHEN 'echo' THEN 3
  WHEN 'holter' THEN 2
  WHEN 'cxr' THEN 2
  WHEN 'ctthorax' THEN 2
  WHEN 'pef' THEN 0.5
  WHEN 'pft' THEN 1
  WHEN 'genexpert' THEN 0.5
  WHEN 'usgabd' THEN 2
  WHEN 'ctabd' THEN 4
  WHEN 'egd' THEN 4
  WHEN 'colonoscopy' THEN 4
  WHEN 'amylase' THEN 1
  WHEN 'ctbrain' THEN 2
  WHEN 'mribrain' THEN 3
  WHEN 'lp' THEN 3
  WHEN 'eeg' THEN 2
  WHEN 'bloodculture' THEN 2
  WHEN 'malaria' THEN 2
  WHEN 'dengue' THEN 2
  WHEN 'widal' THEN 2
  WHEN 'hiv' THEN 3
  WHEN 'sputumcs' THEN 3
  ELSE est_minutes
END;

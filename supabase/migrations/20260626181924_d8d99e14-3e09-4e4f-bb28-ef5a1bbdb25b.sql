
-- Add year_of_study (Indian MBBS 1-5) and tutorial flag to profiles
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS year_of_study smallint,
  ADD COLUMN IF NOT EXISTS tutorial_seen_at timestamptz;

-- Update investigations_catalog turnaround per spec doc
UPDATE public.investigations_catalog SET est_minutes = 1 WHERE slug = 'cbc';
UPDATE public.investigations_catalog SET est_minutes = 1 WHERE slug = 'electrolytes';
UPDATE public.investigations_catalog SET est_minutes = 2 WHERE slug = 'rft';
UPDATE public.investigations_catalog SET est_minutes = 2 WHERE slug = 'lft';
UPDATE public.investigations_catalog SET est_minutes = 3 WHERE slug = 'troponin';
UPDATE public.investigations_catalog SET est_minutes = 2 WHERE slug = 'crp';
UPDATE public.investigations_catalog SET est_minutes = 2 WHERE slug = 'esr';
UPDATE public.investigations_catalog SET est_minutes = 1 WHERE slug = 'rbs';
UPDATE public.investigations_catalog SET est_minutes = 2 WHERE slug = 'hba1c';
UPDATE public.investigations_catalog SET est_minutes = 1 WHERE slug = 'abg';
UPDATE public.investigations_catalog SET est_minutes = 2 WHERE slug = 'coag';
UPDATE public.investigations_catalog SET est_minutes = 2 WHERE slug = 'ddimer';
UPDATE public.investigations_catalog SET est_minutes = 2 WHERE slug = 'lactate';
UPDATE public.investigations_catalog SET est_minutes = 1 WHERE slug = 'lipid';
UPDATE public.investigations_catalog SET est_minutes = 2 WHERE slug = 'tft';
UPDATE public.investigations_catalog SET est_minutes = 1 WHERE slug = 'urinalysis';
UPDATE public.investigations_catalog SET est_minutes = 3 WHERE slug = 'ecg';
UPDATE public.investigations_catalog SET est_minutes = 3 WHERE slug = 'echo';
UPDATE public.investigations_catalog SET est_minutes = 2 WHERE slug = 'holter';
UPDATE public.investigations_catalog SET est_minutes = 2 WHERE slug = 'cxr';
UPDATE public.investigations_catalog SET est_minutes = 2 WHERE slug = 'ctthorax';
UPDATE public.investigations_catalog SET est_minutes = 1 WHERE slug = 'pef';
UPDATE public.investigations_catalog SET est_minutes = 1 WHERE slug = 'pft';
UPDATE public.investigations_catalog SET est_minutes = 1 WHERE slug = 'sputumcs';
UPDATE public.investigations_catalog SET est_minutes = 2 WHERE slug = 'usgabd';
UPDATE public.investigations_catalog SET est_minutes = 4 WHERE slug = 'ctabd';
UPDATE public.investigations_catalog SET est_minutes = 4 WHERE slug = 'egd';
UPDATE public.investigations_catalog SET est_minutes = 4 WHERE slug = 'colonoscopy';
UPDATE public.investigations_catalog SET est_minutes = 1 WHERE slug = 'amylase';
UPDATE public.investigations_catalog SET est_minutes = 2 WHERE slug = 'ctbrain';
UPDATE public.investigations_catalog SET est_minutes = 3 WHERE slug = 'mribrain';
UPDATE public.investigations_catalog SET est_minutes = 3 WHERE slug = 'lp';
UPDATE public.investigations_catalog SET est_minutes = 2 WHERE slug = 'eeg';
UPDATE public.investigations_catalog SET est_minutes = 2 WHERE slug = 'bloodculture';
UPDATE public.investigations_catalog SET est_minutes = 2 WHERE slug = 'malaria';
UPDATE public.investigations_catalog SET est_minutes = 2 WHERE slug = 'dengue';
UPDATE public.investigations_catalog SET est_minutes = 2 WHERE slug = 'widal';
UPDATE public.investigations_catalog SET est_minutes = 3 WHERE slug = 'hiv';
UPDATE public.investigations_catalog SET est_minutes = 3 WHERE slug = 'genexpert';

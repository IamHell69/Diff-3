
-- Add diagnosis name + teaching points to every mode-specific case table
DO $$
DECLARE
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['ward_cases','ed_cases','night_cases','endless_cases'] LOOP
    EXECUTE format('ALTER TABLE public.%I ADD COLUMN IF NOT EXISTS correct_diagnosis text', t);
    EXECUTE format('ALTER TABLE public.%I ADD COLUMN IF NOT EXISTS teaching_points text[] NOT NULL DEFAULT ''{}''', t);
  END LOOP;
END $$;

-- Backfill from disease-key segment of the slug (mode-disease-N)
DO $$
DECLARE
  t text;
  q text;
BEGIN
  FOREACH t IN ARRAY ARRAY['ward_cases','ed_cases','night_cases','endless_cases'] LOOP
    q := format($f$
      UPDATE public.%I SET correct_diagnosis = CASE split_part(slug,'-',2)
        WHEN 'anaphylaxis' THEN 'Anaphylaxis'
        WHEN 'appendicitis' THEN 'Appendicitis'
        WHEN 'asthma' THEN 'Acute Asthma Exacerbation'
        WHEN 'copd' THEN 'COPD Exacerbation'
        WHEN 'dka' THEN 'Diabetic Ketoacidosis'
        WHEN 'gastro' THEN 'Acute Gastroenteritis'
        WHEN 'hf' THEN 'Acute Heart Failure'
        WHEN 'hypoglyc' THEN 'Hypoglycaemia'
        WHEN 'meningitis' THEN 'Bacterial Meningitis'
        WHEN 'migraine' THEN 'Migraine'
        WHEN 'pe' THEN 'Pulmonary Embolism'
        WHEN 'sepsis' THEN 'Sepsis'
        WHEN 'stemi' THEN 'STEMI'
        WHEN 'stroke' THEN 'Acute Ischaemic Stroke'
        WHEN 'uti_simple' THEN 'Urinary Tract Infection'
        ELSE initcap(replace(split_part(slug,'-',2),'_',' '))
      END
      WHERE correct_diagnosis IS NULL
    $f$, t);
    EXECUTE q;
    -- teaching points: simple per-disease pointers
    EXECUTE format($f$
      UPDATE public.%I SET teaching_points = CASE split_part(slug,'-',2)
        WHEN 'stemi' THEN ARRAY['Time is muscle — target door-to-balloon <90 min','Dual antiplatelet + anticoagulation before PCI','ECG within 10 minutes of arrival']
        WHEN 'asthma' THEN ARRAY['Back-to-back salbutamol + ipratropium nebs','Steroids early (oral prednisolone or IV hydrocortisone)','Watch for silent chest and rising CO2']
        WHEN 'sepsis' THEN ARRAY['Sepsis Six within the first hour','Lactate guides resuscitation','Source control is as important as antibiotics']
        WHEN 'dka' THEN ARRAY['Fluids first, then fixed-rate insulin','Replace potassium aggressively','Hourly glucose and ketones']
        WHEN 'stroke' THEN ARRAY['Time of onset determines thrombolysis eligibility','NIHSS guides severity','CT first to exclude haemorrhage']
        WHEN 'pe' THEN ARRAY['Wells score risk-stratifies','D-dimer only useful when pretest probability is low','Anticoagulate before imaging if high suspicion']
        WHEN 'anaphylaxis' THEN ARRAY['IM adrenaline 0.5mg into the anterolateral thigh','Lay flat, raise legs','Repeat adrenaline every 5 min if no response']
        WHEN 'meningitis' THEN ARRAY['Do not delay antibiotics for LP','Dexamethasone for suspected pneumococcal','Public health notification']
        WHEN 'hf' THEN ARRAY['Sit up, oxygen, IV furosemide','GTN if BP allows','Look for the precipitant (ACS, AF, infection)']
        ELSE ARRAY['Take a thorough history','Examine systematically','Treat the patient, not the number']
      END
      WHERE teaching_points = '{}'::text[]
    $f$, t);
  END LOOP;
END $$;

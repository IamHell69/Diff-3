ALTER TABLE public.case_attempts
  ADD COLUMN IF NOT EXISTS interview_transcript jsonb NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS findings_revealed text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS differential_submitted text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS consultant_feedback text,
  ADD COLUMN IF NOT EXISTS score int CHECK (score BETWEEN 0 AND 100);

-- Helper to atomically increment XP and stats once a case completes
CREATE OR REPLACE FUNCTION public.complete_case_attempt(
  _attempt_id uuid,
  _diagnosis text,
  _correct boolean,
  _accuracy int,
  _xp int,
  _score int,
  _feedback text,
  _treatments text[],
  _investigations text[],
  _findings text[],
  _differential text[],
  _transcript jsonb,
  _specialty text
) RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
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
    completed_at = now()
  WHERE id = _attempt_id;

  -- user_stats
  INSERT INTO public.user_stats (user_id, cases_completed, cases_correct, patients_saved, patients_lost)
  VALUES (_user, 1, CASE WHEN _correct THEN 1 ELSE 0 END,
                   CASE WHEN _correct THEN 1 ELSE 0 END,
                   CASE WHEN _correct THEN 0 ELSE 1 END)
  ON CONFLICT (user_id) DO UPDATE SET
    cases_completed = public.user_stats.cases_completed + 1,
    cases_correct = public.user_stats.cases_correct + CASE WHEN _correct THEN 1 ELSE 0 END,
    patients_saved = public.user_stats.patients_saved + CASE WHEN _correct THEN 1 ELSE 0 END,
    patients_lost = public.user_stats.patients_lost + CASE WHEN _correct THEN 0 ELSE 1 END,
    updated_at = now();

  -- profile XP + rank tier
  UPDATE public.profiles SET xp = COALESCE(xp, 0) + _xp, updated_at = now()
  WHERE id = _user;

  -- competency
  INSERT INTO public.competencies (user_id, specialty, xp, level)
  VALUES (_user, _specialty, _xp, GREATEST(1, _xp / 100))
  ON CONFLICT (user_id, specialty) DO UPDATE SET
    xp = public.competencies.xp + _xp,
    level = GREATEST(public.competencies.level, (public.competencies.xp + _xp) / 100),
    updated_at = now();
END;
$$;

REVOKE ALL ON FUNCTION public.complete_case_attempt(uuid,text,boolean,int,int,int,text,text[],text[],text[],text[],jsonb,text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.complete_case_attempt(uuid,text,boolean,int,int,int,text,text[],text[],text[],text[],jsonb,text) TO authenticated;
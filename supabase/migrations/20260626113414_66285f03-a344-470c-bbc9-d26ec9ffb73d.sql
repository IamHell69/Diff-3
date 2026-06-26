ALTER TABLE public.user_stats
  ADD COLUMN IF NOT EXISTS endless_best_streak integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS endless_best_xp integer NOT NULL DEFAULT 0;

UPDATE public.cases
SET mode_eligibility = (
  SELECT ARRAY(SELECT DISTINCT unnest(mode_eligibility || ARRAY['night_shift','endless_shift']::game_mode[]))
);
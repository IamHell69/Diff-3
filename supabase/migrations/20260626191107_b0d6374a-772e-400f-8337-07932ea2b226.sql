CREATE TABLE public.procedure_attempts (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  procedure_id TEXT NOT NULL,
  steps_log JSONB NOT NULL DEFAULT '[]'::jsonb,
  score INTEGER NOT NULL DEFAULT 0,
  max_score INTEGER NOT NULL DEFAULT 0,
  critical_fails TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  complications TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  time_taken_seconds INTEGER NOT NULL DEFAULT 0,
  outcome TEXT NOT NULL DEFAULT 'in_progress',
  grade TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.procedure_attempts TO authenticated;
GRANT ALL ON public.procedure_attempts TO service_role;

ALTER TABLE public.procedure_attempts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own procedure attempts"
  ON public.procedure_attempts FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE TRIGGER trg_procedure_attempts_updated
  BEFORE UPDATE ON public.procedure_attempts
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE INDEX idx_procedure_attempts_user ON public.procedure_attempts(user_id, created_at DESC);

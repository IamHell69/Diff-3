
-- ===== Drop old FK so case_attempts.case_id can point at any mode table =====
ALTER TABLE public.case_attempts DROP CONSTRAINT IF EXISTS case_attempts_case_id_fkey;
ALTER TABLE public.case_attempts ADD COLUMN IF NOT EXISTS mode text NOT NULL DEFAULT 'ward';
ALTER TABLE public.case_attempts DROP CONSTRAINT IF EXISTS case_attempts_mode_check;
ALTER TABLE public.case_attempts ADD CONSTRAINT case_attempts_mode_check
  CHECK (mode IN ('ward','ed','night','endless'));

-- ===== Helper: generate 4 cases tables + child tables programmatically via DO =====
DO $$
DECLARE
  m text;
BEGIN
  FOREACH m IN ARRAY ARRAY['ward','ed','night','endless'] LOOP
    -- Cases table
    EXECUTE format($f$
      CREATE TABLE IF NOT EXISTS public.%I_cases (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        slug text NOT NULL UNIQUE,
        disease_id uuid REFERENCES public.diseases(id) ON DELETE SET NULL,
        patient_name text NOT NULL,
        age int NOT NULL,
        sex text NOT NULL CHECK (sex IN ('M','F','X')),
        portrait_seed text NOT NULL,
        chief_complaint text NOT NULL,
        history_summary text NOT NULL,
        risk_factors text[] NOT NULL DEFAULT '{}',
        comorbidities text[] NOT NULL DEFAULT '{}',
        baseline_vitals jsonb NOT NULL,
        difficulty text NOT NULL CHECK (difficulty IN ('easy','moderate','hard','expert')),
        specialty text NOT NULL,
        correct_treatments text[] NOT NULL DEFAULT '{}',
        red_herring_diagnoses text[] NOT NULL DEFAULT '{}',
        xp_reward int NOT NULL DEFAULT 50,
        featured boolean NOT NULL DEFAULT false,
        created_at timestamptz NOT NULL DEFAULT now(),
        updated_at timestamptz NOT NULL DEFAULT now()
      )$f$, m);

    EXECUTE format('GRANT SELECT ON public.%I_cases TO anon, authenticated', m);
    EXECUTE format('GRANT ALL ON public.%I_cases TO service_role', m);
    EXECUTE format('ALTER TABLE public.%I_cases ENABLE ROW LEVEL SECURITY', m);
    EXECUTE format($p$CREATE POLICY "%1$s_cases_read_all" ON public.%1$I_cases FOR SELECT TO anon, authenticated USING (true)$p$, m);

    -- Findings
    EXECUTE format($f$
      CREATE TABLE IF NOT EXISTS public.%I_findings (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        case_id uuid NOT NULL REFERENCES public.%I_cases(id) ON DELETE CASCADE,
        region text NOT NULL,
        finding text NOT NULL,
        abnormal boolean NOT NULL DEFAULT false,
        sort_order int NOT NULL DEFAULT 0,
        created_at timestamptz NOT NULL DEFAULT now()
      )$f$, m, m);
    EXECUTE format('CREATE INDEX IF NOT EXISTS %I_findings_case_idx ON public.%I_findings(case_id)', m, m);
    EXECUTE format('GRANT SELECT ON public.%I_findings TO anon, authenticated', m);
    EXECUTE format('GRANT ALL ON public.%I_findings TO service_role', m);
    EXECUTE format('ALTER TABLE public.%I_findings ENABLE ROW LEVEL SECURITY', m);
    EXECUTE format($p$CREATE POLICY "%1$s_findings_read_all" ON public.%1$I_findings FOR SELECT TO anon, authenticated USING (true)$p$, m);

    -- Investigations
    EXECUTE format($f$
      CREATE TABLE IF NOT EXISTS public.%I_investigations (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        case_id uuid NOT NULL REFERENCES public.%I_cases(id) ON DELETE CASCADE,
        category text NOT NULL,
        name text NOT NULL,
        result text NOT NULL,
        abnormal boolean NOT NULL DEFAULT false,
        relevance text NOT NULL DEFAULT 'useful',
        turnaround_seconds int NOT NULL DEFAULT 60,
        sort_order int NOT NULL DEFAULT 0,
        created_at timestamptz NOT NULL DEFAULT now()
      )$f$, m, m);
    EXECUTE format('CREATE INDEX IF NOT EXISTS %I_investigations_case_idx ON public.%I_investigations(case_id)', m, m);
    EXECUTE format('GRANT SELECT ON public.%I_investigations TO anon, authenticated', m);
    EXECUTE format('GRANT ALL ON public.%I_investigations TO service_role', m);
    EXECUTE format('ALTER TABLE public.%I_investigations ENABLE ROW LEVEL SECURITY', m);
    EXECUTE format($p$CREATE POLICY "%1$s_investigations_read_all" ON public.%1$I_investigations FOR SELECT TO anon, authenticated USING (true)$p$, m);

    -- Dialogue seeds
    EXECUTE format($f$
      CREATE TABLE IF NOT EXISTS public.%I_dialogue (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        case_id uuid NOT NULL REFERENCES public.%I_cases(id) ON DELETE CASCADE,
        key text NOT NULL,
        prompt text NOT NULL,
        response text NOT NULL,
        sort_order int NOT NULL DEFAULT 0,
        created_at timestamptz NOT NULL DEFAULT now()
      )$f$, m, m);
    EXECUTE format('CREATE INDEX IF NOT EXISTS %I_dialogue_case_idx ON public.%I_dialogue(case_id)', m, m);
    EXECUTE format('GRANT SELECT ON public.%I_dialogue TO anon, authenticated', m);
    EXECUTE format('GRANT ALL ON public.%I_dialogue TO service_role', m);
    EXECUTE format('ALTER TABLE public.%I_dialogue ENABLE ROW LEVEL SECURITY', m);
    EXECUTE format($p$CREATE POLICY "%1$s_dialogue_read_all" ON public.%1$I_dialogue FOR SELECT TO anon, authenticated USING (true)$p$, m);

    -- updated_at trigger on cases table
    EXECUTE format($t$
      DROP TRIGGER IF EXISTS update_%1$I_cases_updated_at ON public.%1$I_cases;
      CREATE TRIGGER update_%1$I_cases_updated_at
        BEFORE UPDATE ON public.%1$I_cases
        FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
    $t$, m);
  END LOOP;
END $$;

-- ===== Update complete_case_attempt RPC to accept mode (additive — keep signature compatible) =====
-- Existing function already works; mode column defaults to 'ward'. A future RPC update can write it explicitly.

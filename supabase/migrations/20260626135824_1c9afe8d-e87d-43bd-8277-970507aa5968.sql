
-- Wave A: Learning Layer

-- Teaching cards cached per (mode, case_slug)
CREATE TABLE public.case_teaching_cards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  mode text NOT NULL,
  case_slug text NOT NULL,
  diagnosis text NOT NULL,
  specialty text,
  pathophysiology text NOT NULL,
  red_flags text[] NOT NULL DEFAULT '{}',
  guideline_reference text,
  mnemonic text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (mode, case_slug)
);

GRANT SELECT ON public.case_teaching_cards TO anon, authenticated;
GRANT ALL ON public.case_teaching_cards TO service_role;

ALTER TABLE public.case_teaching_cards ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Teaching cards are publicly readable"
  ON public.case_teaching_cards FOR SELECT
  USING (true);

CREATE TRIGGER update_case_teaching_cards_updated_at
  BEFORE UPDATE ON public.case_teaching_cards
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Per-user bookmarks
CREATE TABLE public.case_bookmarks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  mode text NOT NULL,
  case_slug text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, mode, case_slug)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.case_bookmarks TO authenticated;
GRANT ALL ON public.case_bookmarks TO service_role;

ALTER TABLE public.case_bookmarks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage their own bookmarks"
  ON public.case_bookmarks FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE INDEX idx_case_bookmarks_user ON public.case_bookmarks(user_id);

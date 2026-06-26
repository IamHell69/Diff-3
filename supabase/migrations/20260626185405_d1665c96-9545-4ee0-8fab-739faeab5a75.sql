
-- user_conduct
CREATE TABLE public.user_conduct (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  strike_count INTEGER NOT NULL DEFAULT 0,
  lifetime_strikes INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','warned','banned')),
  ban_reason TEXT,
  banned_at TIMESTAMPTZ,
  ban_expires_at TIMESTAMPTZ,
  last_violation_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.user_conduct TO authenticated;
GRANT ALL ON public.user_conduct TO service_role;
ALTER TABLE public.user_conduct ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own conduct" ON public.user_conduct
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Admins manage conduct" ON public.user_conduct
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE TRIGGER trg_user_conduct_updated
  BEFORE UPDATE ON public.user_conduct
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- conduct_events
CREATE TABLE public.conduct_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  surface TEXT NOT NULL,
  category TEXT NOT NULL,
  severity INTEGER NOT NULL CHECK (severity BETWEEN 0 AND 3),
  reason TEXT,
  message_excerpt TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.conduct_events TO authenticated;
GRANT ALL ON public.conduct_events TO service_role;
ALTER TABLE public.conduct_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins read conduct events" ON public.conduct_events
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE INDEX idx_conduct_events_user ON public.conduct_events(user_id, created_at DESC);

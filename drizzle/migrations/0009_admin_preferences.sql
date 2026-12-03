CREATE TABLE public.admin_preferences (
  user_id uuid PRIMARY KEY,
  locale text NOT NULL DEFAULT 'ka' CHECK (locale IN ('ka', 'en')),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.admin_preferences TO authenticated;
GRANT ALL ON public.admin_preferences TO service_role;
ALTER TABLE public.admin_preferences ENABLE ROW LEVEL SECURITY;
CREATE POLICY own_select ON public.admin_preferences FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY own_insert ON public.admin_preferences FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid() AND public.has_role(auth.uid(), 'admin'));
CREATE POLICY own_update ON public.admin_preferences FOR UPDATE TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE TABLE public.seasonal_effects_settings (
  id boolean PRIMARY KEY DEFAULT true CHECK (id),
  config jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now(),
  updated_by uuid
);
GRANT SELECT ON public.seasonal_effects_settings TO anon, authenticated;
GRANT INSERT, UPDATE ON public.seasonal_effects_settings TO authenticated;
GRANT ALL ON public.seasonal_effects_settings TO service_role;
ALTER TABLE public.seasonal_effects_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read seasonal effects settings" ON public.seasonal_effects_settings
  FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Admins can add seasonal effects settings" ON public.seasonal_effects_settings
  FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));
CREATE POLICY "Admins can update seasonal effects settings" ON public.seasonal_effects_settings
  FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::public.app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::public.app_role));
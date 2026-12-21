DROP POLICY "Admins can add seasonal effects settings" ON public.seasonal_effects_settings;
DROP POLICY "Admins can update seasonal effects settings" ON public.seasonal_effects_settings;
CREATE POLICY "Admins can add seasonal effects settings" ON public.seasonal_effects_settings
  FOR INSERT TO authenticated WITH CHECK ((select public.has_role((select auth.uid()), 'admin'::public.app_role)));
CREATE POLICY "Admins can update seasonal effects settings" ON public.seasonal_effects_settings
  FOR UPDATE TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin'::public.app_role)))
  WITH CHECK ((select public.has_role((select auth.uid()), 'admin'::public.app_role)));
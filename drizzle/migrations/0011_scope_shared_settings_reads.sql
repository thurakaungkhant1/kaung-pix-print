-- ai_usage_settings: admin-only (existing admin policy covers reads; server functions use the service role)
DROP POLICY IF EXISTS "Signed-in users can view ai settings" ON public.ai_usage_settings;

-- feature_flags: customers read only the storefront switches, admins read all
DROP POLICY IF EXISTS "feature_flags_signed_in_read" ON public.feature_flags;
CREATE POLICY "Customers read storefront switches, admins read all" ON public.feature_flags
  FOR SELECT TO authenticated
  USING (
    key = ANY (ARRAY['digital_products'::text, 'mobile_services'::text, 'kgameshop_game_list'::text, 'kgameshop_merge_manual'::text])
    OR (SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role))
  );

-- chat_earning_settings: admin-only table (existing admin policy), safe values via function
DROP POLICY IF EXISTS "chat_earning_settings_read_signed_in" ON public.chat_earning_settings;
CREATE OR REPLACE FUNCTION public.chat_earning_public_settings()
RETURNS TABLE(enabled boolean, require_vpn boolean, home_country text, reward_per_message integer, daily_cap integer, min_message_length integer, cooldown_seconds integer)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT s.enabled, s.require_vpn, s.home_country, s.reward_per_message, s.daily_cap, s.min_message_length, s.cooldown_seconds
  FROM public.chat_earning_settings s
  WHERE auth.uid() IS NOT NULL
  LIMIT 1
$$;
REVOKE EXECUTE ON FUNCTION public.chat_earning_public_settings() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.chat_earning_public_settings() TO authenticated, service_role;

-- mini_game_settings
DROP POLICY IF EXISTS "Signed-in users can view mini game settings" ON public.mini_game_settings;
CREATE POLICY "Admins can view mini game settings" ON public.mini_game_settings
  FOR SELECT TO authenticated
  USING ((SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)));
CREATE OR REPLACE FUNCTION public.mini_game_public_settings()
RETURNS TABLE(game_id text, is_active boolean, points_override integer)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT s.game_id, s.is_active, s.points_override
  FROM public.mini_game_settings s
  WHERE auth.uid() IS NOT NULL
$$;
REVOKE EXECUTE ON FUNCTION public.mini_game_public_settings() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.mini_game_public_settings() TO authenticated, service_role;

-- game_settings
DROP POLICY IF EXISTS "Signed-in users can view game settings" ON public.game_settings;
CREATE POLICY "Admins can view game settings" ON public.game_settings
  FOR SELECT TO authenticated
  USING ((SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)));
CREATE OR REPLACE FUNCTION public.game_points_public_settings()
RETURNS TABLE(base_play_points integer, win_bonus_points integer, high_score_bonus_points integer, high_score_threshold integer, daily_limit integer, cooldown_seconds integer)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT s.base_play_points, s.win_bonus_points, s.high_score_bonus_points, s.high_score_threshold, s.daily_limit, s.cooldown_seconds
  FROM public.game_settings s
  WHERE auth.uid() IS NOT NULL
  ORDER BY s.updated_at DESC
  LIMIT 1
$$;
REVOKE EXECUTE ON FUNCTION public.game_points_public_settings() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.game_points_public_settings() TO authenticated, service_role;

-- seasonal_effects_settings: public gets only the animation config
DROP POLICY IF EXISTS "Anyone can read seasonal effects settings" ON public.seasonal_effects_settings;
CREATE POLICY "Admins can view seasonal effects settings" ON public.seasonal_effects_settings
  FOR SELECT TO authenticated
  USING ((SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)));
CREATE OR REPLACE FUNCTION public.seasonal_effects_config()
RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT s.config FROM public.seasonal_effects_settings s LIMIT 1
$$;
REVOKE EXECUTE ON FUNCTION public.seasonal_effects_config() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.seasonal_effects_config() TO anon, authenticated, service_role;

-- mlbb_dex_sync_state: public gets only the status summary (no error text)
DROP POLICY IF EXISTS "Anyone can view MLBBDex update status" ON public.mlbb_dex_sync_state;
CREATE POLICY "Admins can view MLBBDex update status" ON public.mlbb_dex_sync_state
  FOR SELECT TO authenticated
  USING ((SELECT public.has_role((SELECT auth.uid()), 'admin'::public.app_role)));
CREATE OR REPLACE FUNCTION public.mlbb_dex_status()
RETURNS TABLE(status text, last_attempt_at timestamptz, last_success_at timestamptz, events_count integer, skins_count integer, source_name text, source_url text, source_license text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT s.status, s.last_attempt_at, s.last_success_at, s.events_count, s.skins_count, s.source_name, s.source_url, s.source_license
  FROM public.mlbb_dex_sync_state s
  LIMIT 1
$$;
REVOKE EXECUTE ON FUNCTION public.mlbb_dex_status() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.mlbb_dex_status() TO anon, authenticated, service_role;
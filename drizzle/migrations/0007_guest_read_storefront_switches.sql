CREATE POLICY "Guests can read storefront switches"
ON public.feature_flags
FOR SELECT
TO anon
USING (key IN ('digital_products', 'mobile_services', 'kgameshop_game_list', 'kgameshop_merge_manual'));
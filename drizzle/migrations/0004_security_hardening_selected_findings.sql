-- 1. Server-only token that database triggers present to notification functions
CREATE TABLE IF NOT EXISTS public.internal_tokens (
  name text PRIMARY KEY,
  token text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
REVOKE ALL ON public.internal_tokens FROM PUBLIC, anon, authenticated;
GRANT ALL ON public.internal_tokens TO service_role;
ALTER TABLE public.internal_tokens ENABLE ROW LEVEL SECURITY;

INSERT INTO public.internal_tokens (name, token)
VALUES ('notify', replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''))
ON CONFLICT (name) DO NOTHING;

CREATE OR REPLACE FUNCTION public.notify_n8n_on_order_insert()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
BEGIN
  BEGIN
    PERFORM net.http_post(
      url := 'https://ojoenxchuzqonpixomkl.supabase.co/functions/v1/notify-order-n8n',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'X-Internal-Token', (SELECT token FROM public.internal_tokens WHERE name = 'notify')
      ),
      body := jsonb_build_object('order_id', NEW.id)
    );
  EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'notify_n8n_on_order_insert failed: %', SQLERRM;
  END;
  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.notify_telegram_on_order_insert()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
BEGIN
  BEGIN
    PERFORM net.http_post(
      url := 'https://ojoenxchuzqonpixomkl.supabase.co/functions/v1/notify-order-telegram',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'X-Internal-Token', (SELECT token FROM public.internal_tokens WHERE name = 'notify')
      ),
      body := jsonb_build_object('order_id', NEW.id)
    );
  EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'notify_telegram_on_order_insert failed: %', SQLERRM;
  END;
  RETURN NEW;
END;
$function$;

CREATE OR REPLACE FUNCTION public.notify_telegram_on_deposit_insert()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
BEGIN
  BEGIN
    PERFORM net.http_post(
      url := 'https://ojoenxchuzqonpixomkl.supabase.co/functions/v1/notify-deposit-telegram',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'X-Internal-Token', (SELECT token FROM public.internal_tokens WHERE name = 'notify')
      ),
      body := jsonb_build_object('deposit_id', NEW.id)
    );
  EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'notify_telegram_on_deposit_insert failed: %', SQLERRM;
  END;
  RETURN NEW;
END;
$function$;

-- 2. No role is granted from a hardcoded email at sign-up
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE
  referrer_id uuid;
  ref_code text;
  user_name text;
  user_phone text;
  user_avatar text;
BEGIN
  ref_code := NEW.raw_user_meta_data->>'referral_code';

  IF ref_code IS NOT NULL THEN
    SELECT id INTO referrer_id FROM public.profiles WHERE referral_code = ref_code;
  END IF;

  user_name := LEFT(TRIM(COALESCE(
    NEW.raw_user_meta_data->>'name',
    NEW.raw_user_meta_data->>'full_name',
    NEW.raw_user_meta_data->>'display_name',
    split_part(COALESCE(NEW.email, ''), '@', 1),
    'User'
  )), 100);

  user_phone := LEFT(TRIM(COALESCE(NEW.raw_user_meta_data->>'phone_number', NEW.phone, '')), 20);
  IF user_phone = '' THEN user_phone := NULL; END IF;

  user_avatar := LEFT(COALESCE(
    NEW.raw_user_meta_data->>'avatar_url',
    NEW.raw_user_meta_data->>'picture',
    ''
  ), 500);
  IF user_avatar = '' THEN user_avatar := NULL; END IF;

  INSERT INTO public.profiles (id, name, phone_number, email, referral_code, referred_by, avatar_url)
  VALUES (
    NEW.id, user_name, user_phone, NEW.email,
    public.generate_referral_code(), referrer_id, user_avatar
  )
  ON CONFLICT (id) DO NOTHING;

  IF referrer_id IS NOT NULL THEN
    UPDATE public.profiles SET points = points + 15 WHERE id = referrer_id;
    INSERT INTO public.point_transactions (user_id, amount, transaction_type, description)
    VALUES (referrer_id, 15, 'referral', 'Earned 15 points for referring a new user');
    UPDATE public.profiles SET points = points + 10 WHERE id = NEW.id;
    INSERT INTO public.point_transactions (user_id, amount, transaction_type, description)
    VALUES (NEW.id, 10, 'referral', 'Welcome bonus: 10 points for joining via referral');
  END IF;

  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'user')
  ON CONFLICT DO NOTHING;

  RETURN NEW;
END;
$function$;

-- 3. A caller can only check their own role (server contexts unaffected)
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role app_role)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
      AND (
        _user_id = auth.uid()
        OR COALESCE(auth.role(), 'service_role') NOT IN ('anon', 'authenticated')
      )
  )
$function$;

-- 4. Resellers are bound to an account, not to an email claim
ALTER TABLE public.resellers ADD COLUMN IF NOT EXISTS user_id uuid;
CREATE INDEX IF NOT EXISTS resellers_user_id_idx ON public.resellers (user_id);

CREATE OR REPLACE FUNCTION public.bind_reseller_account()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO ''
AS $function$
BEGIN
  IF TG_OP = 'INSERT' OR OLD.user_id IS NULL OR lower(NEW.email) IS DISTINCT FROM lower(OLD.email) THEN
    NEW.user_id := (SELECT u.id FROM auth.users u WHERE lower(u.email) = lower(NEW.email) ORDER BY u.created_at LIMIT 1);
  ELSE
    NEW.user_id := OLD.user_id;
  END IF;
  RETURN NEW;
END;
$function$;

DROP TRIGGER IF EXISTS bind_reseller_account ON public.resellers;
CREATE TRIGGER bind_reseller_account
  BEFORE INSERT OR UPDATE ON public.resellers
  FOR EACH ROW EXECUTE FUNCTION public.bind_reseller_account();

DROP POLICY IF EXISTS "Reseller reads own row" ON public.resellers;
CREATE POLICY "Reseller reads own row" ON public.resellers
  FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));

-- 5. Customers cannot change payment / approval fields of their invitations
CREATE OR REPLACE FUNCTION public.protect_ai_invitation_fields()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
BEGIN
  IF (current_setting('role', true) = 'service_role')
     OR public.has_role(auth.uid(), 'admin'::app_role) THEN
    RETURN NEW;
  END IF;
  IF NEW.paid IS DISTINCT FROM OLD.paid
     OR NEW.status IS DISTINCT FROM OLD.status
     OR NEW.price_mmk IS DISTINCT FROM OLD.price_mmk
     OR NEW.approved_by IS DISTINCT FROM OLD.approved_by
     OR NEW.approved_at IS DISTINCT FROM OLD.approved_at
     OR NEW.user_id IS DISTINCT FROM OLD.user_id THEN
    RAISE EXCEPTION 'Payment and approval fields can only be changed by admins';
  END IF;
  RETURN NEW;
END;
$function$;

DROP TRIGGER IF EXISTS protect_ai_invitation_fields ON public.ai_invitations;
CREATE TRIGGER protect_ai_invitation_fields
  BEFORE UPDATE ON public.ai_invitations
  FOR EACH ROW EXECUTE FUNCTION public.protect_ai_invitation_fields();

-- 6. Settings are readable by signed-in users only
DROP POLICY IF EXISTS "Anyone can view ai settings" ON public.ai_usage_settings;
CREATE POLICY "Signed-in users can view ai settings" ON public.ai_usage_settings
  FOR SELECT TO authenticated USING ((SELECT auth.uid()) IS NOT NULL);

DROP POLICY IF EXISTS "chat_earning_settings_read_all" ON public.chat_earning_settings;
CREATE POLICY "chat_earning_settings_read_signed_in" ON public.chat_earning_settings
  FOR SELECT TO authenticated USING ((SELECT auth.uid()) IS NOT NULL);

DROP POLICY IF EXISTS "Anyone can view mini game settings" ON public.mini_game_settings;
CREATE POLICY "Signed-in users can view mini game settings" ON public.mini_game_settings
  FOR SELECT TO authenticated USING ((SELECT auth.uid()) IS NOT NULL);

DROP POLICY IF EXISTS "Anyone can view game settings" ON public.game_settings;
CREATE POLICY "Signed-in users can view game settings" ON public.game_settings
  FOR SELECT TO authenticated USING ((SELECT auth.uid()) IS NOT NULL);

DROP POLICY IF EXISTS "feature_flags_public_read" ON public.feature_flags;
CREATE POLICY "feature_flags_signed_in_read" ON public.feature_flags
  FOR SELECT TO authenticated USING ((SELECT auth.uid()) IS NOT NULL);

-- 7. Only admins upload to ai-photos from the app
DROP POLICY IF EXISTS "ai-photos auth insert" ON storage.objects;
CREATE POLICY "ai-photos admin insert" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'ai-photos' AND (SELECT public.has_role((SELECT auth.uid()), 'admin'::app_role)));
CREATE TABLE public.mmpay_payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id text NOT NULL UNIQUE,
  user_id uuid NOT NULL,
  amount numeric NOT NULL CHECK (amount > 0),
  currency text NOT NULL DEFAULT 'MMK',
  environment text NOT NULL DEFAULT 'sandbox' CHECK (environment IN ('sandbox','live')),
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending','credited','failed','cancelled','expired','refunded','review')),
  transaction_ref_id text,
  vendor text,
  method text,
  vendor_qr_ref_id text,
  provider_status text,
  review_reason text,
  refund_reported_at timestamptz,
  credited_at timestamptz,
  wallet_transaction_id uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX mmpay_payments_transaction_ref_uidx
  ON public.mmpay_payments (transaction_ref_id) WHERE transaction_ref_id IS NOT NULL;
CREATE INDEX mmpay_payments_user_created_idx ON public.mmpay_payments (user_id, created_at DESC);

GRANT SELECT ON public.mmpay_payments TO authenticated;
GRANT ALL ON public.mmpay_payments TO service_role;
ALTER TABLE public.mmpay_payments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Customers read own MMPay payments, admins read all"
  ON public.mmpay_payments FOR SELECT TO authenticated
  USING (user_id = (select auth.uid())
         OR (select public.has_role((select auth.uid()), 'admin'::app_role)));

CREATE TABLE public.mmpay_webhook_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  received_at timestamptz NOT NULL DEFAULT now(),
  last_received_at timestamptz NOT NULL DEFAULT now(),
  delivery_count integer NOT NULL DEFAULT 1,
  signature_valid boolean NOT NULL,
  signature_mode text,
  nonce text,
  body_sha256 text NOT NULL,
  order_id text,
  provider_status text,
  transaction_ref_id text,
  payload jsonb,
  payment_id uuid,
  result text,
  detail text
);
CREATE UNIQUE INDEX mmpay_webhook_events_valid_uidx
  ON public.mmpay_webhook_events (nonce, body_sha256) WHERE signature_valid;
CREATE INDEX mmpay_webhook_events_order_idx ON public.mmpay_webhook_events (order_id);
CREATE INDEX mmpay_webhook_events_received_idx ON public.mmpay_webhook_events (received_at DESC);

GRANT SELECT ON public.mmpay_webhook_events TO authenticated;
GRANT ALL ON public.mmpay_webhook_events TO service_role;
ALTER TABLE public.mmpay_webhook_events ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins read MMPay webhook events"
  ON public.mmpay_webhook_events FOR SELECT TO authenticated
  USING ((select public.has_role((select auth.uid()), 'admin'::app_role)));

CREATE OR REPLACE FUNCTION public.mmpay_apply_webhook(
  p_event_id uuid,
  p_order_id text,
  p_status text,
  p_amount numeric,
  p_currency text,
  p_transaction_ref_id text,
  p_environment text,
  p_vendor text DEFAULT NULL,
  p_method text DEFAULT NULL,
  p_vendor_qr_ref_id text DEFAULT NULL
) RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  p public.mmpay_payments%ROWTYPE;
  v_status text := upper(btrim(coalesce(p_status, '')));
  v_ref text := NULLIF(btrim(coalesce(p_transaction_ref_id, '')), '');
  v_result text;
  v_detail text;
  v_balance numeric;
  v_new numeric;
  v_tx uuid;
BEGIN
  IF current_setting('role', true) <> 'service_role' THEN
    RAISE EXCEPTION 'Service role only';
  END IF;

  SELECT * INTO p FROM public.mmpay_payments WHERE order_id = p_order_id FOR UPDATE;

  IF NOT FOUND THEN
    v_result := 'unknown_order';
  ELSIF p.environment <> p_environment THEN
    v_result := 'environment_mismatch';
    v_detail := 'payment is ' || p.environment || ', webhook is ' || coalesce(p_environment, '?');
  ELSIF v_status = 'SUCCESS' THEN
    IF p.status = 'credited' THEN
      v_result := 'already_credited';
    ELSIF p.status <> 'pending' THEN
      v_result := 'held_for_review';
      v_detail := 'success received while payment was ' || p.status;
    ELSIF p_amount IS NULL OR p_amount <> p.amount
          OR upper(btrim(coalesce(p_currency, ''))) <> upper(p.currency) THEN
      v_result := 'held_for_review';
      v_detail := 'amount or currency mismatch: expected ' || p.amount::text || ' ' || p.currency
                  || ', got ' || coalesce(p_amount::text, '?') || ' ' || coalesce(p_currency, '?');
    ELSIF v_ref IS NULL THEN
      v_result := 'held_for_review';
      v_detail := 'success without a transaction ID';
    ELSIF EXISTS (SELECT 1 FROM public.mmpay_payments o
                   WHERE o.transaction_ref_id = v_ref AND o.id <> p.id) THEN
      v_result := 'held_for_review';
      v_detail := 'transaction ID already used by another payment';
    ELSE
      PERFORM set_config('app.wallet_bypass', 'on', true);

      SELECT COALESCE(wallet_balance, 0) INTO v_balance
        FROM public.profiles WHERE id = p.user_id FOR UPDATE;
      IF NOT FOUND THEN
        v_result := 'held_for_review';
        v_detail := 'customer profile not found';
      ELSE
        v_new := v_balance + p.amount;
        UPDATE public.profiles SET wallet_balance = v_new WHERE id = p.user_id;

        INSERT INTO public.wallet_transactions
          (user_id, amount, transaction_type, reference_id, description, balance_after)
        VALUES
          (p.user_id, p.amount, 'deposit', p.id, 'MyanMyanPay deposit ' || p.order_id, v_new)
        RETURNING id INTO v_tx;

        UPDATE public.mmpay_payments
           SET status = 'credited', transaction_ref_id = v_ref, provider_status = v_status,
               vendor = p_vendor, method = p_method, vendor_qr_ref_id = p_vendor_qr_ref_id,
               credited_at = now(), wallet_transaction_id = v_tx, review_reason = NULL,
               updated_at = now()
         WHERE id = p.id;

        INSERT INTO public.notifications (title, message, target_type, target_user_id, created_by)
        VALUES (
          'ငွေဖြည့်ခြင်း အောင်မြင်ပါသည်',
          'Your deposit of ' || p.amount::text || ' MMK has been added to your wallet.',
          'user', p.user_id, p.user_id
        );

        v_result := 'credited';
      END IF;
    END IF;

    IF v_result = 'held_for_review' THEN
      UPDATE public.mmpay_payments
         SET status = CASE WHEN status = 'pending' THEN 'review' ELSE status END,
             review_reason = v_detail, provider_status = v_status, updated_at = now()
       WHERE id = p.id;
    END IF;
  ELSIF v_status IN ('FAILED','CANCELLED','EXPIRED') THEN
    IF p.status = 'pending' THEN
      UPDATE public.mmpay_payments
         SET status = lower(v_status), provider_status = v_status, updated_at = now()
       WHERE id = p.id;
      v_result := 'marked_' || lower(v_status);
    ELSE
      v_result := 'ignored';
      v_detail := v_status || ' received while payment was ' || p.status;
    END IF;
  ELSIF v_status = 'REFUNDED' THEN
    IF p.status = 'credited' THEN
      UPDATE public.mmpay_payments
         SET refund_reported_at = COALESCE(refund_reported_at, now()),
             review_reason = 'refund reported after wallet credit', provider_status = v_status,
             updated_at = now()
       WHERE id = p.id;
      v_result := 'refund_needs_review';
    ELSIF p.status = 'pending' THEN
      UPDATE public.mmpay_payments
         SET status = 'refunded', refund_reported_at = now(), provider_status = v_status,
             updated_at = now()
       WHERE id = p.id;
      v_result := 'marked_refunded';
    ELSE
      v_result := 'ignored';
      v_detail := 'REFUNDED received while payment was ' || p.status;
    END IF;
  ELSIF v_status = 'PENDING' THEN
    v_result := 'noted';
  ELSE
    v_result := 'ignored';
    v_detail := 'unrecognised status';
  END IF;

  UPDATE public.mmpay_webhook_events
     SET result = v_result, detail = v_detail, payment_id = p.id
   WHERE id = p_event_id;

  RETURN jsonb_build_object('result', v_result, 'detail', v_detail, 'payment_id', p.id);
END;
$$;

REVOKE EXECUTE ON FUNCTION public.mmpay_apply_webhook(uuid, text, text, numeric, text, text, text, text, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.mmpay_apply_webhook(uuid, text, text, numeric, text, text, text, text, text, text) TO service_role;
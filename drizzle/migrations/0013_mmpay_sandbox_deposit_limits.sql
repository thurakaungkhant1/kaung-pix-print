ALTER TABLE public.mmpay_payments
  ADD CONSTRAINT mmpay_payments_deposit_limits CHECK (amount >= 1000 AND amount <= 500000 AND amount = trunc(amount)),
  ADD CONSTRAINT mmpay_payments_currency_mmk CHECK (currency = 'MMK'),
  ADD CONSTRAINT mmpay_payments_sandbox_only CHECK (environment = 'sandbox');

COMMENT ON CONSTRAINT mmpay_payments_sandbox_only ON public.mmpay_payments IS 'Production payments are disabled; remove only with the owner''s approval to go live.';
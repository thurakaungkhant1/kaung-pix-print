// MyanMyanPay payment webhook. Public endpoint: authenticated only by the official
// X-Mmpay-Signature / X-Mmpay-Nonce HMAC. Crediting happens once, inside public.mmpay_apply_webhook.
import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { handleMmpayWebhook } from "./handler.ts";

Deno.serve((req) =>
  handleMmpayWebhook(req, {
    env: (name) => Deno.env.get(name),
    admin: createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!),
    corsHeaders,
  })
);

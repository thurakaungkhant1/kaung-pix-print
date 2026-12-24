// MyanMyanPay webhook request handling, separated from index.ts so it can be tested
// with a fake database and a fake MyanMyanPay API. Behaviour is unchanged.
import {
  depositProblem, fetchMmpayPayment, mmpayEnvironment, mmpayTestKeysOnly, MmpayWebhookSchema, recheckProblem, sha256Hex,
  verifyMmpaySignature,
} from "./mmpay.ts";

// deno-lint-ignore no-explicit-any
export interface MmpayDeps { env: (name: string) => string | undefined; admin: any; fetcher?: typeof fetch; corsHeaders?: Record<string, string> }

const MAX_BODY = 64 * 1024;

export async function handleMmpayWebhook(req: Request, { env, admin, fetcher, corsHeaders }: MmpayDeps): Promise<Response> {
  const json = (o: unknown, status = 200) =>
    new Response(JSON.stringify(o), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });
  const received = () => json({ received: true }); // response format required by MyanMyanPay

  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const secretKey = env("MMPAY_SECRET_KEY") ?? "";
  if (!secretKey) { console.error("MMPAY_SECRET_KEY not configured"); return json({ error: "Webhook not configured" }, 503); }

  // Sandbox test mode only: with anything but a pair of test keys the webhook does nothing at all.
  const publishableKey = env("MMPAY_PUBLISHABLE_KEY") ?? "";
  if (!mmpayTestKeysOnly(secretKey, publishableKey)) {
    console.error("mmpay webhook refused: production payments are disabled (test keys required)");
    return json({ error: "Production payments are disabled" }, 503);
  }

  const raw = await req.text();
  if (raw.length > MAX_BODY) return json({ error: "Payload too large" }, 413);
  const nonce = (req.headers.get("x-mmpay-nonce") ?? "").trim();
  const signature = (req.headers.get("x-mmpay-signature") ?? "").trim();
  if (!raw || !nonce || !signature || nonce.length > 200 || signature.length > 200) {
    return json({ error: "Missing signature headers" }, 401);
  }

  const bodyHash = await sha256Hex(raw);
  const mode = await verifyMmpaySignature(secretKey, nonce, signature, raw);
  if (!mode) {
    await admin.from("mmpay_webhook_events").insert({
      signature_valid: false, nonce, body_sha256: bodyHash, result: "invalid_signature",
    });
    return json({ error: "Invalid signature" }, 401);
  }

  let body: unknown = null;
  try { body = JSON.parse(raw); } catch { /* handled by the schema below */ }
  const parsed = MmpayWebhookSchema.safeParse(body);

  // One event row per signed message; a redelivery of the same message reuses it.
  let eventId: string;
  const row = {
    signature_valid: true, signature_mode: mode, nonce, body_sha256: bodyHash,
    payload: body && typeof body === "object" ? body : null,
    order_id: parsed.success ? parsed.data.orderId : null,
    provider_status: parsed.success ? parsed.data.status : null,
    transaction_ref_id: parsed.success ? parsed.data.transactionRefId ?? null : null,
    result: parsed.success ? null : "invalid_payload",
    detail: parsed.success ? null : JSON.stringify(parsed.error.flatten().fieldErrors).slice(0, 500),
  };
  const ins = await admin.from("mmpay_webhook_events").insert(row).select("id").single();
  if (ins.data) {
    eventId = ins.data.id;
  } else if (ins.error?.code === "23505") {
    const prev = await admin.from("mmpay_webhook_events").select("id,delivery_count")
      .eq("nonce", nonce).eq("body_sha256", bodyHash).eq("signature_valid", true).single();
    if (!prev.data) { console.error("mmpay event lookup failed", prev.error?.message); return json({ error: "Temporary failure" }, 500); }
    eventId = prev.data.id;
    await admin.from("mmpay_webhook_events")
      .update({ delivery_count: prev.data.delivery_count + 1, last_received_at: new Date().toISOString() }).eq("id", eventId);
  } else {
    console.error("mmpay event insert failed", ins.error?.message);
    return json({ error: "Temporary failure" }, 500);
  }

  if (!parsed.success) return json({ error: parsed.error.flatten().fieldErrors }, 400);
  const hook = parsed.data;
  const note = (result: string, detail: string | null) =>
    admin.from("mmpay_webhook_events").update({ result, detail }).eq("id", eventId);

  const environment = mmpayEnvironment(secretKey, publishableKey);

  // Before crediting, confirm the success and our application ID with MyanMyanPay itself.
  if (hook.status === "SUCCESS") {
    // A success outside the deposit limits, or not in MMK, is never credited.
    const limitProblem = depositProblem(hook.amount, hook.currency);
    if (limitProblem) {
      await note("amount_out_of_limits", limitProblem);
      return received();
    }
    const { data: pay } = await admin.from("mmpay_payments").select("status").eq("order_id", hook.orderId).maybeSingle();
    if (pay?.status === "pending") {
      const appId = env("MMPAY_APP_ID") ?? "";
      const apiBaseUrl = env("MMPAY_API_BASE_URL") ?? "";
      if (!appId || !publishableKey || !apiBaseUrl) {
        await note("recheck_unavailable", "MMPAY_APP_ID, MMPAY_PUBLISHABLE_KEY or MMPAY_API_BASE_URL not configured");
        return json({ error: "Payment confirmation not configured" }, 503);
      }
      let remote: Record<string, unknown>;
      try {
        remote = await fetchMmpayPayment({ appId, publishableKey, secretKey, apiBaseUrl }, hook.orderId, fetcher);
      } catch (e) {
        await note("recheck_failed", String((e as Error).message).slice(0, 300));
        return json({ error: "Could not confirm payment, please retry" }, 502);
      }
      const problem = recheckProblem(remote, hook, appId);
      if (problem) {
        await note("recheck_mismatch", problem);
        return received();
      }
    }
  }

  const { data, error } = await admin.rpc("mmpay_apply_webhook", {
    p_event_id: eventId,
    p_order_id: hook.orderId,
    p_status: hook.status,
    p_amount: hook.amount,
    p_currency: hook.currency,
    p_transaction_ref_id: hook.transactionRefId ?? "",
    p_environment: environment,
    p_vendor: hook.vendor ?? null,
    p_method: hook.method ?? null,
    p_vendor_qr_ref_id: hook.vendorQrRefId ?? null,
  });
  if (error) {
    console.error("mmpay_apply_webhook failed", error.message);
    await note("processing_error", error.message.slice(0, 300));
    return json({ error: "Temporary failure" }, 500);
  }
  console.log("mmpay webhook", hook.orderId, hook.status, (data as { result?: string })?.result);
  return received();
}

// MyanMyanPay helpers. Formats follow the official docs (docs.myanmyanpay.com/sdk-node)
// and the published mmpay-node-sdk v1.1.4: signature = hex HMAC-SHA256(secretKey, `${nonce}.${body}`).
import { z } from "npm:zod@^4.4.3";

const enc = new TextEncoder();
const hex = (buf: ArrayBuffer) =>
  Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");

export async function sha256Hex(text: string) {
  return hex(await crypto.subtle.digest("SHA-256", enc.encode(text)));
}

export async function mmpaySignature(secretKey: string, nonce: string, body: string) {
  const key = await crypto.subtle.importKey("raw", enc.encode(secretKey), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return hex(await crypto.subtle.sign("HMAC", key, enc.encode(`${nonce}.${body}`)));
}

export function safeEqual(a: string, b: string) {
  if (!a || a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

export type SignatureMode = "raw" | "reserialized";

// The docs' example signs JSON.stringify(req.body); the raw body is tried first, then that form.
export async function verifyMmpaySignature(
  secretKey: string, nonce: string, signature: string, rawBody: string,
): Promise<SignatureMode | null> {
  if (!secretKey || !nonce || !signature || !rawBody) return null;
  const given = signature.trim().toLowerCase();
  if (safeEqual(given, await mmpaySignature(secretKey, nonce, rawBody))) return "raw";
  let reserialized: string;
  try { reserialized = JSON.stringify(JSON.parse(rawBody)); } catch { return null; }
  if (reserialized !== rawBody && safeEqual(given, await mmpaySignature(secretKey, nonce, reserialized))) return "reserialized";
  return null;
}

export const MMPAY_STATUSES = ["PENDING", "SUCCESS", "FAILED", "REFUNDED", "CANCELLED", "EXPIRED"] as const;

// Incoming body as documented under "Handling Webhooks".
export const MmpayWebhookSchema = z.object({
  orderId: z.string().trim().min(1).max(200),
  amount: z.number().finite().positive(),
  currency: z.string().trim().min(1).max(10),
  status: z.enum(MMPAY_STATUSES),
  vendor: z.string().max(100).nullish(),
  method: z.string().max(50).nullish(),
  condition: z.string().max(50).nullish(),
  transactionRefId: z.string().max(200).nullish(),
  vendorQrRefId: z.string().max(200).nullish(),
}).passthrough();
export type MmpayWebhook = z.infer<typeof MmpayWebhookSchema>;

// Same convention as the SDK: test keys contain "_test_".
export const mmpayEnvironment = (secretKey: string, publishableKey = ""): "sandbox" | "live" =>
  secretKey.includes("_test_") || publishableKey.includes("_test_") ? "sandbox" : "live";

// Sandbox lock: both keys must be test keys. Anything else counts as production, which is disabled.
export const mmpayTestKeysOnly = (secretKey: string, publishableKey: string) =>
  secretKey.includes("_test_") && publishableKey.includes("_test_");

// Deposit limits confirmed by the owner (whole MMK). public.mmpay_payments carries the same limits as constraints.
export const MMPAY_MIN_DEPOSIT = 1000;
export const MMPAY_MAX_DEPOSIT = 500000;

export function depositProblem(amount: number, currency: string): string | null {
  if (currency.trim().toUpperCase() !== "MMK") return "currency is not MMK";
  if (!Number.isInteger(amount)) return "amount is not whole MMK";
  if (amount < MMPAY_MIN_DEPOSIT) return `amount is below the ${MMPAY_MIN_DEPOSIT} MMK minimum`;
  if (amount > MMPAY_MAX_DEPOSIT) return `amount is above the ${MMPAY_MAX_DEPOSIT} MMK maximum`;
  return null;
}

export interface MmpayConfig { appId: string; publishableKey: string; secretKey: string; apiBaseUrl: string }

// "Get Payment Information", mirroring the SDK: handshake for a one-time token, then /payments/get.
export async function fetchMmpayPayment(cfg: MmpayConfig, orderId: string, fetcher: typeof fetch = fetch) {
  const sandbox = mmpayEnvironment(cfg.secretKey, cfg.publishableKey) === "sandbox";
  const base = cfg.apiBaseUrl.replace(/\/+$/, "");
  const nonce = Date.now().toString();
  const post = async (path: string, body: string, headerNonce: string, btoken?: string) => {
    const res = await fetcher(`${base}/payments/${path}`, {
      method: "POST",
      body,
      signal: AbortSignal.timeout(10_000),
      headers: {
        "Authorization": `Bearer ${cfg.publishableKey}`,
        ...(btoken ? { "X-Mmpay-Btoken": btoken } : {}),
        "X-Mmpay-Nonce": headerNonce,
        "X-Mmpay-Signature": await mmpaySignature(cfg.secretKey, headerNonce, body),
        "Content-Type": "application/json",
      },
    });
    const data = await res.json().catch(() => null);
    if (!res.ok || !data) throw new Error(`MMPay ${path} responded ${res.status}`);
    return data as Record<string, unknown>;
  };
  const payload = JSON.stringify({ orderId, nonce });
  const hs = await post(sandbox ? "sandbox-handshake" : "handshake", payload, Date.now().toString());
  if (typeof hs.token !== "string" || !hs.token) throw new Error("MMPay handshake returned no token");
  return await post(sandbox ? "sandbox-get" : "get", payload, nonce, hs.token);
}

// MyanMyanPay settles in MMK only (SDK types: currency: 'MMK'), and the documented
// "Get Payment Information" response lists no currency field.
export const MMPAY_DEFAULT_CURRENCY = "MMK";
const currencyCode = (v: unknown) => (typeof v === "string" ? v.trim().toUpperCase() : "");

// A webhook SUCCESS is credited only when MyanMyanPay's own record agrees with it and with our app ID.
export function recheckProblem(remote: Record<string, unknown>, hook: MmpayWebhook, appId: string): string | null {
  if (remote.orderId !== hook.orderId) return "order reference differs";
  if (remote.appId !== appId) return "application ID differs";
  if (remote.status !== "SUCCESS") return `MyanMyanPay reports status ${String(remote.status)}`;
  if (Number(remote.amount) !== hook.amount) return "amount differs";
  // Currency: the remote value must match when MyanMyanPay sends one; when it sends none,
  // only the documented currency is accepted, so an unconfirmed currency never credits.
  const remoteCurrency = currencyCode(remote.currency);
  const hookCurrency = currencyCode(hook.currency);
  if (remoteCurrency) {
    if (remoteCurrency !== hookCurrency) return "currency differs";
  } else if (hookCurrency !== MMPAY_DEFAULT_CURRENCY) {
    return "currency not confirmed by MyanMyanPay";
  }
  return null;
}

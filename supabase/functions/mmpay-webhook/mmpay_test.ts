import { assertEquals } from "jsr:@std/assert@1";
import { createHmac } from "node:crypto";
import {
  depositProblem, fetchMmpayPayment, mmpayEnvironment, mmpayTestKeysOnly, mmpaySignature, MmpayWebhookSchema, recheckProblem, verifyMmpaySignature,
} from "./mmpay.ts";

const SECRET = "sk_test_unit";
const hook = { orderId: "ORD-1", amount: 5000, currency: "MMK", vendor: "KBZPay", method: "QR", status: "SUCCESS", condition: "PRISTINE", transactionRefId: "T1", vendorQrRefId: "Q1" };

Deno.test("signature matches the official SDK formula (HMAC-SHA256 of nonce.body, hex)", async () => {
  const body = JSON.stringify(hook);
  const sdk = createHmac("sha256", SECRET).update(`123.${body}`).digest("hex");
  assertEquals(await mmpaySignature(SECRET, "123", body), sdk);
  assertEquals(await verifyMmpaySignature(SECRET, "123", sdk, body), "raw");
});

Deno.test("a body signed as JSON.stringify(parsed) is accepted when the raw body has other spacing", async () => {
  const pretty = JSON.stringify(hook, null, 2);
  const sig = await mmpaySignature(SECRET, "9", JSON.stringify(hook));
  assertEquals(await verifyMmpaySignature(SECRET, "9", sig, pretty), "reserialized");
});

Deno.test("wrong secret, wrong nonce, changed body and missing parts are rejected", async () => {
  const body = JSON.stringify(hook);
  const sig = await mmpaySignature(SECRET, "1", body);
  assertEquals(await verifyMmpaySignature("sk_test_other", "1", sig, body), null);
  assertEquals(await verifyMmpaySignature(SECRET, "2", sig, body), null);
  assertEquals(await verifyMmpaySignature(SECRET, "1", sig, body.replace("5000", "50000")), null);
  assertEquals(await verifyMmpaySignature(SECRET, "", sig, body), null);
  assertEquals(await verifyMmpaySignature(SECRET, "1", "", body), null);
});

Deno.test("payload validation requires order, positive amount, currency and a documented status", () => {
  assertEquals(MmpayWebhookSchema.safeParse(hook).success, true);
  assertEquals(MmpayWebhookSchema.safeParse({ ...hook, amount: -1 }).success, false);
  assertEquals(MmpayWebhookSchema.safeParse({ ...hook, amount: "5000" }).success, false);
  assertEquals(MmpayWebhookSchema.safeParse({ ...hook, status: "PAID" }).success, false);
  assertEquals(MmpayWebhookSchema.safeParse({ ...hook, orderId: "" }).success, false);
});

Deno.test("re-check blocks a success that MyanMyanPay's record does not confirm", () => {
  const parsed = MmpayWebhookSchema.parse(hook);
  const remote = { orderId: "ORD-1", appId: "MM1", amount: 5000, status: "SUCCESS" };
  assertEquals(recheckProblem(remote, parsed, "MM1"), null);
  assertEquals(recheckProblem({ ...remote, appId: "MM2" }, parsed, "MM1"), "application ID differs");
  assertEquals(recheckProblem({ ...remote, amount: 500 }, parsed, "MM1"), "amount differs");
  assertEquals(recheckProblem({ ...remote, status: "PENDING" }, parsed, "MM1"), "MyanMyanPay reports status PENDING");
  assertEquals(recheckProblem({ ...remote, orderId: "ORD-2" }, parsed, "MM1"), "order reference differs");
});

Deno.test("re-check compares MyanMyanPay's currency with the webhook currency", () => {
  const parsed = MmpayWebhookSchema.parse(hook);
  const remote = { orderId: "ORD-1", appId: "MM1", amount: 5000, status: "SUCCESS" };
  assertEquals(recheckProblem({ ...remote, currency: "MMK" }, parsed, "MM1"), null);
  assertEquals(recheckProblem({ ...remote, currency: " mmk " }, parsed, "MM1"), null);
  assertEquals(recheckProblem({ ...remote, currency: "USD" }, parsed, "MM1"), "currency differs");
  const usdHook = MmpayWebhookSchema.parse({ ...hook, currency: "USD" });
  assertEquals(recheckProblem({ ...remote, currency: "MMK" }, usdHook, "MM1"), "currency differs");
  assertEquals(recheckProblem({ ...remote, currency: "USD" }, usdHook, "MM1"), null);
  // The documented Get Payment response has no currency: only MMK is accepted then.
  assertEquals(recheckProblem(remote, parsed, "MM1"), null);
  assertEquals(recheckProblem(remote, usdHook, "MM1"), "currency not confirmed by MyanMyanPay");
});

Deno.test("test keys use the sandbox endpoints with a handshake token", async () => {
  assertEquals(mmpayEnvironment("sk_test_x"), "sandbox");
  assertEquals(mmpayEnvironment("sk_live_x", "pk_live_x"), "live");
  const calls: { url: string; headers: Record<string, string>; body: string }[] = [];
  const fake = ((url: string, init: RequestInit) => {
    calls.push({ url, headers: init.headers as Record<string, string>, body: String(init.body) });
    const out = url.endsWith("handshake") ? { token: "tok" } : { orderId: "ORD-1", status: "SUCCESS" };
    return Promise.resolve(new Response(JSON.stringify(out), { status: 200 }));
  }) as unknown as typeof fetch;
  const res = await fetchMmpayPayment({ appId: "MM1", publishableKey: "pk_test_x", secretKey: SECRET, apiBaseUrl: "https://api.example/" }, "ORD-1", fake);
  assertEquals(res.status, "SUCCESS");
  assertEquals(calls.map((c) => c.url), ["https://api.example/payments/sandbox-handshake", "https://api.example/payments/sandbox-get"]);
  assertEquals(calls[1].headers["X-Mmpay-Btoken"], "tok");
  assertEquals(calls[1].headers["X-Mmpay-Signature"], await mmpaySignature(SECRET, calls[1].headers["X-Mmpay-Nonce"], calls[1].body));
});

Deno.test("deposit limits are 1,000 to 500,000 whole MMK", () => {
  assertEquals([1000, 250000, 500000].map((a) => depositProblem(a, "MMK")), [null, null, null]);
  assertEquals(depositProblem(999, "MMK"), "amount is below the 1000 MMK minimum");
  assertEquals(depositProblem(500001, "MMK"), "amount is above the 500000 MMK maximum");
  assertEquals(depositProblem(1500.5, "MMK"), "amount is not whole MMK");
  assertEquals(depositProblem(5000, "USD"), "currency is not MMK");
});

Deno.test("only a pair of test keys counts as sandbox", () => {
  assertEquals(mmpayTestKeysOnly("sk_test_a", "pk_test_a"), true);
  assertEquals([mmpayTestKeysOnly("sk_live_a", "pk_test_a"), mmpayTestKeysOnly("sk_test_a", "pk_live_a"), mmpayTestKeysOnly("sk_test_a", "")], [false, false, false]);
});

// Request-level tests for the MyanMyanPay webhook, with an in-memory database and a fake MyanMyanPay API.
// The crediting rules themselves live in public.mmpay_apply_webhook and are tested against real SQL.
import { assertEquals } from "jsr:@std/assert@1";
import { handleMmpayWebhook } from "./handler.ts";
import { mmpaySignature } from "./mmpay.ts";

const ENV: Record<string, string> = {
  MMPAY_SECRET_KEY: "sk_test_unit", MMPAY_PUBLISHABLE_KEY: "pk_test_unit",
  MMPAY_APP_ID: "MM1", MMPAY_API_BASE_URL: "https://api.example",
};
const hook = { orderId: "ORD-1", amount: 5000, currency: "MMK", vendor: "KBZPay", method: "QR", status: "SUCCESS", condition: "PRISTINE", transactionRefId: "T1", vendorQrRefId: "Q1" };
const remoteOk = { orderId: "ORD-1", appId: "MM1", amount: 5000, status: "SUCCESS" };
type Row = Record<string, unknown>;

// Minimal stand-in for the database client: only the calls the handler makes.
function fakeDb(paymentStatus: string | null = "pending") {
  const events: Row[] = [];
  const rpcCalls: Row[] = [];
  const from = (table: string) => {
    let op = "select"; let values: Row = {}; const filters: Row = {};
    const run = () => {
      if (table === "mmpay_payments") return { data: paymentStatus ? { status: paymentStatus } : null, error: null };
      if (op === "insert") {
        const clash = values.signature_valid && events.some((e) => e.signature_valid && e.nonce === values.nonce && e.body_sha256 === values.body_sha256);
        if (clash) return { data: null, error: { code: "23505", message: "duplicate key" } };
        const row = { id: `evt-${events.length + 1}`, delivery_count: 1, ...values };
        events.push(row);
        return { data: row, error: null };
      }
      const hit = events.find((e) => Object.entries(filters).every(([k, v]) => e[k] === v));
      if (op === "update" && hit) Object.assign(hit, values);
      return { data: hit ?? null, error: null };
    };
    const q = {
      insert: (v: Row) => { op = "insert"; values = v; return q; },
      update: (v: Row) => { op = "update"; values = v; return q; },
      select: () => q,
      eq: (k: string, v: unknown) => { filters[k] = v; return q; },
      single: () => Promise.resolve(run()),
      maybeSingle: () => Promise.resolve(run()),
      then: (ok: (r: unknown) => unknown) => Promise.resolve(run()).then(ok),
    };
    return q;
  };
  const rpc = (name: string, args: Row) => { rpcCalls.push({ name, ...args }); return Promise.resolve({ data: { result: "credited" }, error: null }); };
  return { admin: { from, rpc }, events, rpcCalls };
}

const fakeApi = (remote: Row | null) => {
  const calls: string[] = [];
  const fetcher = ((url: string) => {
    calls.push(url);
    if (!remote) return Promise.resolve(new Response("down", { status: 500 }));
    return Promise.resolve(new Response(JSON.stringify(url.endsWith("handshake") ? { token: "tok" } : remote), { status: 200 }));
  }) as unknown as typeof fetch;
  return { fetcher, calls };
};

async function send(db: ReturnType<typeof fakeDb>, opts: { body?: Row; nonce?: string; signature?: string; remote?: Row | null; env?: Record<string, string> } = {}) {
  const raw = JSON.stringify(opts.body ?? hook);
  const nonce = opts.nonce ?? "1766558000000";
  const env = opts.env ?? ENV;
  const signature = opts.signature ?? await mmpaySignature(ENV.MMPAY_SECRET_KEY, nonce, raw);
  const api = fakeApi(opts.remote === undefined ? remoteOk : opts.remote);
  const res = await handleMmpayWebhook(
    new Request("https://x/functions/v1/mmpay-webhook", { method: "POST", body: raw, headers: { "content-type": "application/json", "x-mmpay-nonce": nonce, "x-mmpay-signature": signature } }),
    { env: (k) => env[k], admin: db.admin, fetcher: api.fetcher },
  );
  return { status: res.status, body: await res.json(), api };
}

Deno.test("valid signature: confirmed success is passed to the crediting function once and answered 200 {received:true}", async () => {
  const db = fakeDb();
  const r = await send(db);
  assertEquals([r.status, r.body], [200, { received: true }]);
  assertEquals(r.api.calls, ["https://api.example/payments/sandbox-handshake", "https://api.example/payments/sandbox-get"]);
  assertEquals(db.rpcCalls.length, 1);
  const c = db.rpcCalls[0];
  assertEquals([c.name, c.p_order_id, c.p_status, c.p_amount, c.p_currency, c.p_transaction_ref_id, c.p_environment],
    ["mmpay_apply_webhook", "ORD-1", "SUCCESS", 5000, "MMK", "T1", "sandbox"]);
  assertEquals(db.events.length, 1);
  assertEquals(db.events[0].signature_valid, true);
});

Deno.test("invalid signature: 401, recorded, never re-checked and never credited", async () => {
  const db = fakeDb();
  const r = await send(db, { signature: "0".repeat(64) });
  assertEquals(r.status, 401);
  assertEquals(db.events.map((e) => [e.signature_valid, e.result]), [[false, "invalid_signature"]]);
  assertEquals([r.api.calls.length, db.rpcCalls.length], [0, 0]);
});

Deno.test("a signature made for another body or nonce is rejected", async () => {
  const db = fakeDb();
  const sig = await mmpaySignature(ENV.MMPAY_SECRET_KEY, "1", JSON.stringify(hook));
  assertEquals((await send(db, { nonce: "1", signature: sig, body: { ...hook, amount: 500000 } })).status, 401);
  assertEquals((await send(db, { nonce: "2", signature: sig })).status, 401);
  assertEquals(db.rpcCalls.length, 0);
});

Deno.test("missing signature headers or missing secret key are refused before anything is stored", async () => {
  const db = fakeDb();
  const noHeaders = await handleMmpayWebhook(new Request("https://x", { method: "POST", body: JSON.stringify(hook) }), { env: (k) => ENV[k], admin: db.admin });
  assertEquals(noHeaders.status, 401); await noHeaders.text();
  assertEquals((await send(db, { env: {} })).status, 503);
  assertEquals([db.events.length, db.rpcCalls.length], [0, 0]);
});

Deno.test("duplicate callback: the same signed message reuses one event row and counts the redelivery", async () => {
  const db = fakeDb();
  assertEquals((await send(db)).status, 200);
  assertEquals((await send(db)).status, 200);
  assertEquals(db.events.length, 1);
  assertEquals(db.events[0].delivery_count, 2);
  // Both deliveries reach the crediting function with the same event; it credits only a pending payment.
  assertEquals(db.rpcCalls.map((c) => c.p_event_id), ["evt-1", "evt-1"]);
});

Deno.test("duplicate callback after crediting: MyanMyanPay is not asked again and the database decides", async () => {
  const db = fakeDb("credited");
  const r = await send(db);
  assertEquals([r.status, r.api.calls.length, db.rpcCalls.length], [200, 0, 1]);
});

for (const [name, remote, detail] of [
  ["amount mismatch", { ...remoteOk, amount: 500 }, "amount differs"],
  ["currency mismatch", { ...remoteOk, currency: "USD" }, "currency differs"],
  ["status mismatch", { ...remoteOk, status: "PENDING" }, "MyanMyanPay reports status PENDING"],
  ["application ID mismatch", { ...remoteOk, appId: "MM2" }, "application ID differs"],
  ["order reference mismatch", { ...remoteOk, orderId: "ORD-9" }, "order reference differs"],
] as const) {
  Deno.test(`remote payment ${name}: acknowledged, recorded, not credited`, async () => {
    const db = fakeDb();
    const r = await send(db, { remote });
    assertEquals([r.status, r.body], [200, { received: true }]);
    assertEquals([db.events[0].result, db.events[0].detail], ["recheck_mismatch", detail]);
    assertEquals(db.rpcCalls.length, 0);
  });
}

Deno.test("a success that is not in MMK is recorded and never credited", async () => {
  const db = fakeDb();
  const r = await send(db, { body: { ...hook, currency: "USD" } });
  assertEquals([db.events[0].result, db.events[0].detail], ["amount_out_of_limits", "currency is not MMK"]);
  assertEquals([r.api.calls.length, db.rpcCalls.length], [0, 0]);
});

for (const [amount, detail] of [
  [999, "amount is below the 1000 MMK minimum"],
  [500001, "amount is above the 500000 MMK maximum"],
  [1000.5, "amount is not whole MMK"],
] as const) {
  Deno.test(`deposit limits: a success for ${amount} MMK is acknowledged, recorded and never credited`, async () => {
    const db = fakeDb();
    const r = await send(db, { body: { ...hook, amount }, remote: { ...remoteOk, amount } });
    assertEquals([r.status, r.body], [200, { received: true }]);
    assertEquals([db.events[0].result, db.events[0].detail], ["amount_out_of_limits", detail]);
    assertEquals([r.api.calls.length, db.rpcCalls.length], [0, 0]);
  });
}

Deno.test("deposit limits: exactly 1,000 and exactly 500,000 MMK are allowed through", async () => {
  for (const amount of [1000, 500000]) {
    const db = fakeDb();
    await send(db, { body: { ...hook, amount }, remote: { ...remoteOk, amount } });
    assertEquals(db.rpcCalls.map((c) => c.p_amount), [amount]);
  }
});

for (const [name, keys] of [
  ["live keys", { MMPAY_SECRET_KEY: "sk_live_unit", MMPAY_PUBLISHABLE_KEY: "pk_live_unit" }],
  ["a live secret key with a test publishable key", { MMPAY_SECRET_KEY: "sk_live_unit", MMPAY_PUBLISHABLE_KEY: "pk_test_unit" }],
  ["a test secret key with a live publishable key", { MMPAY_SECRET_KEY: "sk_test_unit", MMPAY_PUBLISHABLE_KEY: "pk_live_unit" }],
] as const) {
  Deno.test(`production disabled: with ${name} the webhook answers 503 and stores, checks and credits nothing`, async () => {
    const db = fakeDb();
    const nonce = "1766558000000";
    const signature = await mmpaySignature(keys.MMPAY_SECRET_KEY, nonce, JSON.stringify(hook));
    const r = await send(db, { env: { ...ENV, ...keys }, nonce, signature });
    assertEquals(r.status, 503);
    assertEquals([db.events.length, r.api.calls.length, db.rpcCalls.length], [0, 0, 0]);
  });
}

Deno.test("MyanMyanPay unreachable or re-check keys missing: retry is requested and nothing is credited", async () => {
  let db = fakeDb();
  assertEquals((await send(db, { remote: null })).status, 502);
  assertEquals([db.events[0].result, db.rpcCalls.length], ["recheck_failed", 0]);
  db = fakeDb();
  assertEquals((await send(db, { env: { MMPAY_SECRET_KEY: ENV.MMPAY_SECRET_KEY, MMPAY_PUBLISHABLE_KEY: ENV.MMPAY_PUBLISHABLE_KEY } })).status, 503);
  assertEquals([db.events[0].result, db.rpcCalls.length], ["recheck_unavailable", 0]);
});

Deno.test("malformed but signed payload is recorded and answered 400; GET is 405", async () => {
  const db = fakeDb();
  assertEquals((await send(db, { body: { ...hook, amount: "5000" } })).status, 400);
  assertEquals([db.events[0].result, db.rpcCalls.length], ["invalid_payload", 0]);
  const get = await handleMmpayWebhook(new Request("https://x"), { env: (k) => ENV[k], admin: db.admin });
  assertEquals(get.status, 405); await get.text();
});

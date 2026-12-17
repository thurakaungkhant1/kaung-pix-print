import { describe, expect, it } from "bun:test";
import { buildOrderBody, orderFormat, parseApiFields, playerCheckOutcome, storedIds, validateApiFields } from "./kgameshop-fields.ts";

// Shapes copied from the live VPS GET /products responses.
const telegram = { ok: true, game: "k-Telegram", region: null, products: [{ product_id: "4329", name: "50 Stars", price_usd: 0.7754 }] };
const pubg = { ok: true, game: "v2-pubg_mobile_manual", provider: "kapi-v2", fields: [{ key: "player_id", type: "text", label: "Player ID" }], products: [] };
const mlbb = { ok: true, game: "v2-mobile_legends_global", provider: "kapi-v2", fields: [{ key: "player_id", type: "text", label: "Player ID" }, { key: "server_id", type: "text", label: "Server ID" }], products: [] };
const three = { fields: [
  { key: "uid", type: "number", label: "UID" },
  { key: "region", type: "select", label: "Region", options: ["asia", { value: "eu", label: "Europe" }] },
  { key: "character", type: "text", label: "Character", required: false },
] };
const ref = { reference: "order-1", game: "g", product_id: "p1" };

describe("KGameShop order fields", () => {
  it("1/10. Telegram and other Legacy games keep today's player_id payload", () => {
    expect(parseApiFields(telegram)).toBeNull();
    expect(orderFormat(telegram)).toBe("legacy");
    expect(buildOrderBody("legacy", { ...ref, values: { player_id: "tguser" }, playerId: "tguser", serverId: null }))
      .toEqual({ player_id: "tguser", reference: "order-1", game: "g", product_id: "p1", server_id: null });
    expect(buildOrderBody("legacy", { ...ref, values: { user_id: "1", zone_id: "2" }, playerId: "1", serverId: "2" }))
      .toEqual({ user_id: "1", zone_id: "2", reference: "order-1", game: "g", product_id: "p1", player_id: "1", server_id: "2" });
  });

  it("2. PUBG V2 sends player_id inside fields only", () => {
    const f = parseApiFields(pubg)!;
    const { values, errors } = validateApiFields(f, { fields: { player_id: " 5123456789 " }, player_id: "ignored", server_id: "ignored" });
    expect(errors).toEqual([]);
    expect(buildOrderBody(orderFormat(pubg), { ...ref, values })).toEqual({ ...ref, fields: { player_id: "5123456789" } });
  });

  it("3. Mobile Legends V2 keeps player_id + server_id keys", () => {
    const { values } = validateApiFields(parseApiFields(mlbb)!, { fields: { player_id: "123", server_id: "2001" } });
    expect(buildOrderBody("v2", { ...ref, values })).toEqual({ ...ref, fields: { player_id: "123", server_id: "2001" } });
    expect(storedIds(parseApiFields(mlbb)!, values)).toEqual({ gameId: "123", serverId: "2001" });
  });

  it("4/5/6. three fields, dropdown and optional field all reach the payload by key", () => {
    const f = parseApiFields(three)!;
    const full = validateApiFields(f, { fields: { uid: "9001", region: "eu", character: "Hero" } });
    expect(full.errors).toEqual([]);
    expect(buildOrderBody("v2", { ...ref, values: full.values }).fields).toEqual({ uid: "9001", region: "eu", character: "Hero" });
    const noOptional = validateApiFields(f, { fields: { uid: "9001", region: "asia", character: "" } });
    expect(noOptional.errors).toEqual([]);
    expect(noOptional.values).toEqual({ uid: "9001", region: "asia" });
  });

  it("7. an empty fields array needs no input and no player check", () => {
    const f = parseApiFields({ fields: [] })!;
    expect(f).toEqual([]);
    expect(validateApiFields(f, {})).toEqual({ values: {}, errors: [] });
    expect(buildOrderBody("v2", { ...ref, values: {} })).toEqual({ ...ref, fields: {} });
    expect(playerCheckOutcome(f, null)).toBe("skip");
  });

  it("8. missing required fields are rejected, never filled by position", () => {
    const f = parseApiFields(mlbb)!;
    expect(validateApiFields(f, { fields: { player_id: "123" } }).errors).toEqual(["Server ID is required"]);
    expect(validateApiFields(f, { player_id: "123", server_id: "2001" }).errors).toEqual(["Player ID is required", "Server ID is required"]);
  });

  it("9. invalid values are rejected", () => {
    const f = parseApiFields(three)!;
    expect(validateApiFields(f, { fields: { uid: "12ab", region: "mars" } }).errors).toEqual(["UID is not valid", "Region is not valid"]);
    expect(validateApiFields(parseApiFields(pubg)!, { fields: { player_id: "x".repeat(101) } }).errors).toEqual(["Player ID is not valid"]);
    expect(validateApiFields(parseApiFields(pubg)!, { fields: { player_id: { a: 1 } } }).errors).toEqual(["Player ID is required"]);
    const ruled = parseApiFields({ fields: [{ key: "player_id", label: "Player ID", pattern: "^\\d{8,10}$" }] })!;
    expect(validateApiFields(ruled, { fields: { player_id: "123" } }).errors).toEqual(["Player ID is not valid"]);
  });

  it("player check: verified passes, unsupported does not block, a failed lookup still blocks", () => {
    const f = parseApiFields(pubg)!;
    expect(playerCheckOutcome(f, { ok: true, can_pay: true, username: "A" })).toBe("verified");
    expect(playerCheckOutcome(f, { ok: true, can_pay: false, username: "A" })).toBe("blocked");
    expect(playerCheckOutcome(f, { ok: false, can_pay: false, message: "This game does not support ID pre-validation; provider will receive the submitted fields." })).toBe("unsupported");
    expect(playerCheckOutcome(f, { ok: false, can_pay: false, message: "Player ID မမှန်ပါ — စစ်ပြီး ပြန်ထည့်ပါ" })).toBe("blocked");
    expect(playerCheckOutcome(f, null)).toBe("blocked");
  });
});

import { describe, expect, it } from "bun:test";
import { automaticKgPackage, kgFieldPayload, kgMissingField, normalizeKgFields, resolveKgFields } from "./kgameshop";

describe("Removing a store price override", () => {
  const product = { product_id: "86", name: "86 Diamonds", price_usd: 1.25 };
  it("restores the current rate price without deleting the product used by orders", () => {
    expect(automaticKgPackage(product, 4500)).toEqual({ kgameshop_region: "auto", price: 5625, cost_price: 5625, name: "86 Diamonds" });
    expect(automaticKgPackage(product, 5000).price).toBe(6250);
  });
  it("rejects an invalid rate rather than resetting a price to zero", () => {
    for (const rate of [0, -1, NaN, Infinity]) expect(() => automaticKgPackage(product, rate)).toThrow();
  });
});

const legacy = [{ key: "player_id", label: "Player ID" }];

describe("KGameShop dynamic fields", () => {
  it("uses API fields as the primary schema, with their own keys", () => {
    const api = normalizeKgFields([
      { key: "player_id", type: "text", label: "Player ID" },
      { key: "server_id", type: "text", label: "Server ID" },
      { key: "region", type: "select", label: "Region", options: ["asia", { value: "eu", label: "Europe" }], required: false },
    ]);
    const fields = resolveKgFields(api, legacy)!;
    expect(fields.map((f) => f.key)).toEqual(["player_id", "server_id", "region"]);
    expect(fields[2].options).toEqual([{ value: "asia", label: "asia" }, { value: "eu", label: "Europe" }]);
    expect(kgMissingField(fields, { player_id: "1", server_id: " " })?.key).toBe("server_id");
    expect(kgMissingField(fields, { player_id: "1", server_id: "2" })).toBeUndefined();
  });

  it("falls back to the legacy schema when fields are missing or null", () => {
    expect(normalizeKgFields(undefined)).toBeNull();
    expect(resolveKgFields(null, legacy)).toBe(legacy);
    expect(resolveKgFields(undefined, legacy)).toBe(legacy);
  });

  it("renders zero inputs for an explicitly empty array", () => {
    expect(resolveKgFields(normalizeKgFields([]), legacy)).toEqual([]);
  });

  it("sends values by API key and keeps player_id for single-ID games", () => {
    expect(kgFieldPayload(legacy, { player_id: " 123 ", server_id: "stale" })).toEqual({
      fields: { player_id: "123" }, player_id: "123", server_id: undefined,
    });
    const two = [{ key: "user_id", label: "User ID" }, { key: "zone_id", label: "Zone ID" }];
    expect(kgFieldPayload(two, { user_id: "1", zone_id: "2" })).toMatchObject({ fields: { user_id: "1", zone_id: "2" }, player_id: "1", server_id: "2" });
  });
});

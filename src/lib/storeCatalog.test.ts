import { expect, test } from "bun:test";
import { partitionStoreCatalog } from "./gameOrder";

test("BIGO is digital, never in Game List, and its original data is preserved", () => {
  const bigo = { category_key: "k-bigo", id: "original", price: 12000, cost_price: 9500, provider: "kapi", image_url: "original-image", is_active: true };
  const other = { category_key: "k-mlbb-global" };
  const result = partitionStoreCatalog([other, bigo]);
  expect(result.games).toEqual([other]);
  expect(result.digitalProducts).toEqual([bigo]);
  expect(result.digitalProducts[0]).toBe(bigo);
});

test("Telegram is digital with its exact case-sensitive API key unchanged", () => {
  const telegram = { category_key: "k-Telegram", id: "k-Telegram" };
  const other = { category_key: "v2-pubg_mobile_manual", id: "pubg" };
  const result = partitionStoreCatalog([telegram, other]);
  expect(result.games).toEqual([other]);
  expect(result.digitalProducts[0]).toBe(telegram);
  expect(result.digitalProducts[0].category_key).toBe("k-Telegram");
});
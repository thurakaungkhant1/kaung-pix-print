import { expect, test } from "bun:test";
import { mobileShopSelection, mobileShopUrl } from "./homeProducts";

test("Mytel, U9 and ATOM shortcuts select Shop Mobile and the requested operator", () => {
  for (const operator of ["Mytel", "U9", "ATOM", "Ooredoo"]) {
    const url = new URL(mobileShopUrl(operator), "https://store.example");
    expect(url.pathname).toBe("/game");
    expect(mobileShopSelection(url.searchParams)).toEqual({ operator });
  }
});

test("mobile shortcuts never take over existing Telegram or BIGO detail links", () => {
  for (const key of ["k-Telegram", "k-bigo"]) {
    expect(mobileShopSelection(new URLSearchParams(`view=shop&g=${key}`))).toBeNull();
  }
  expect(mobileShopSelection(new URLSearchParams("view=shop"))).toBeNull();
});
import { describe, expect, it } from "bun:test";
import { clearPendingCheckout, loginUrl, PENDING_CHECKOUT_TTL_MS, readPendingCheckout, safeRedirect, savePendingCheckout } from "./pendingCheckout";

const memory = () => {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) };
};

describe("guest checkout selection", () => {
  it("restores the package and player IDs chosen before sign-in", () => {
    const s = memory();
    savePendingCheckout("/game", { product: { id: 7 }, gameId: "12345678", serverId: "2001" }, s, 1000);
    expect(readPendingCheckout("/game", s, 2000)).toEqual({ product: { id: 7 }, gameId: "12345678", serverId: "2001" });
  });

  it("is not restored on a different page", () => {
    const s = memory();
    savePendingCheckout("/game", { gameId: "1" }, s, 1000);
    expect(readPendingCheckout("/product/5", s, 2000)).toBeNull();
  });

  it("expires after 30 minutes", () => {
    const s = memory();
    savePendingCheckout("/game", { gameId: "1" }, s, 0);
    expect(readPendingCheckout("/game", s, PENDING_CHECKOUT_TTL_MS + 1)).toBeNull();
  });

  it("is gone once cleared", () => {
    const s = memory();
    savePendingCheckout("/game", { gameId: "1" }, s, 0);
    clearPendingCheckout(s);
    expect(readPendingCheckout("/game", s, 1)).toBeNull();
  });
});

describe("return path after sign-in", () => {
  it("keeps same-site paths", () => {
    expect(safeRedirect("/game?g=mlbb")).toBe("/game?g=mlbb");
    expect(loginUrl("/game?g=mlbb")).toBe("/auth/login?redirectTo=%2Fgame%3Fg%3Dmlbb");
  });
  it("rejects other sites", () => {
    expect(safeRedirect("//evil.example")).toBeNull();
    expect(safeRedirect("/\\evil.example")).toBeNull();
    expect(safeRedirect("https://evil.example")).toBeNull();
    expect(safeRedirect(null)).toBeNull();
  });
});

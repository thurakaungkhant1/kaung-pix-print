// Guest checkout intent: what a visitor picked before being sent to sign in.
// Kept in sessionStorage so it survives the sign-in redirect in the same tab / WebView
// and never outlives the browsing session. No order is created from it without the buyer confirming.
const KEY = "kaung_pending_checkout";
export const PENDING_CHECKOUT_TTL_MS = 30 * 60 * 1000;

type Store = Pick<Storage, "getItem" | "setItem" | "removeItem">;
const store = (): Store | null => {
  try { return window.sessionStorage; } catch { return null; }
};

/** Only same-site paths may be used as a post-login destination. */
export const safeRedirect = (path: string | null | undefined): string | null =>
  path && path.startsWith("/") && !path.startsWith("//") && !path.includes("\\") ? path : null;

export const loginUrl = (returnTo: string) => `/auth/login?redirectTo=${encodeURIComponent(returnTo)}`;

export function savePendingCheckout<T>(page: string, data: T, s: Store | null = store(), now = Date.now()) {
  try { s?.setItem(KEY, JSON.stringify({ page, savedAt: now, data })); } catch { /* storage unavailable */ }
}

/** Returns the saved selection for this page, or null when there is none or it is older than 30 minutes. */
export function readPendingCheckout<T>(page: string, s: Store | null = store(), now = Date.now()): T | null {
  try {
    const raw = s?.getItem(KEY);
    if (!raw) return null;
    const saved = JSON.parse(raw);
    if (!saved || typeof saved.savedAt !== "number" || now - saved.savedAt > PENDING_CHECKOUT_TTL_MS) {
      s?.removeItem(KEY);
      return null;
    }
    return saved.page === page ? (saved.data as T) : null;
  } catch {
    return null;
  }
}

export function clearPendingCheckout(s: Store | null = store()) {
  try { s?.removeItem(KEY); } catch { /* ignore */ }
}

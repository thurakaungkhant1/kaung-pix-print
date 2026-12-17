// Dynamic KGameShop account fields taken from the VPS GET /products response.
// Pure helpers (no network, no secrets). NOT yet imported by kgameshop-order:
// wiring them in deploys immediately, so it waits for the owner's approval.

export type KgApiOption = { value: string; label: string };
export type KgApiField = {
  key: string; label: string; type: string; required: boolean; placeholder?: string;
  options?: KgApiOption[]; pattern?: string; minLength?: number; maxLength?: number;
};
export type KgOrderFormat = "v2" | "legacy";

const num = (v: unknown) => (Number.isFinite(Number(v)) && v !== null && v !== "" ? Number(v) : undefined);

// null = the response carries no `fields` array (Legacy game). [] = the game needs no input.
export function parseApiFields(cat: any): KgApiField[] | null {
  if (!cat || Array.isArray(cat) || !Array.isArray(cat.fields)) return null;
  return cat.fields
    .filter((f: any) => f && typeof f.key === "string" && f.key)
    .map((f: any) => ({
      key: f.key,
      label: String(f.label || f.key),
      type: String(f.type || "text").toLowerCase(),
      required: f.required !== false,
      placeholder: f.placeholder ? String(f.placeholder) : undefined,
      options: Array.isArray(f.options)
        ? f.options.map((o: any) => o && typeof o === "object"
            ? { value: String(o.value ?? o.id ?? o.key ?? ""), label: String(o.label ?? o.name ?? o.value ?? "") }
            : { value: String(o), label: String(o) })
        : undefined,
      pattern: typeof (f.pattern ?? f.regex) === "string" ? String(f.pattern ?? f.regex) : undefined,
      minLength: num(f.min_length ?? f.minLength),
      maxLength: num(f.max_length ?? f.maxLength),
    }));
}

// API-defined fields make the game a V2 order; without them the Legacy schema and payload stay as they are.
export const orderFormat = (cat: any): KgOrderFormat => (parseApiFields(cat) ? "v2" : "legacy");

// Reads values strictly by API key from body.fields (never by position) and validates them.
export function validateApiFields(fields: KgApiField[], body: any) {
  const src = body?.fields && typeof body.fields === "object" && !Array.isArray(body.fields) ? body.fields : {};
  const values: Record<string, string> = {};
  const errors: string[] = [];
  for (const f of fields) {
    const raw = src[f.key];
    const v = typeof raw === "string" || typeof raw === "number" ? String(raw).trim() : "";
    if (!v) { if (f.required) errors.push(`${f.label} is required`); continue; }
    const max = Math.min(f.maxLength ?? 100, 200);
    let bad = v.length > max || (f.minLength !== undefined && v.length < f.minLength);
    if (f.options?.length) bad ||= !f.options.some((o) => o.value === v);
    else if (f.type === "number") bad ||= !/^\d+$/.test(v);
    else if (f.type === "email") bad ||= !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
    if (!bad && f.pattern) { try { bad = !new RegExp(f.pattern).test(v); } catch { /* ignore a broken API pattern */ } }
    if (bad) errors.push(`${f.label} is not valid`); else values[f.key] = v;
  }
  return { values, errors };
}

// The two order columns the app already has (orders.game_id / orders.server_id); display only.
export function storedIds(fields: KgApiField[], values: Record<string, string>) {
  const rest = fields.map((f) => f.key).filter((k) => k !== "player_id" && k !== "server_id" && values[k]);
  const gameId = values.player_id ?? values[rest.shift() ?? ""] ?? "";
  const serverId = values.server_id ?? values[rest.shift() ?? ""] ?? null;
  return { gameId, serverId };
}

// V2: exact API keys inside `fields`. Legacy: the payload the VPS already receives today, unchanged.
export function buildOrderBody(format: KgOrderFormat, o: {
  reference: string; game: string; product_id: string; values: Record<string, string>;
  playerId?: string; serverId?: string | null;
}) {
  const base = { reference: o.reference, game: o.game, product_id: o.product_id };
  return format === "v2"
    ? { ...base, fields: { ...o.values } }
    : { ...o.values, ...base, player_id: o.playerId, server_id: o.serverId ?? null };
}

// The VPS gives no capability flag, so "unsupported" is read from its own check-player answer.
const UNSUPPORTED = /does not support ID pre-validation/i;
export type PlayerCheck = { ok: boolean; can_pay: boolean; username?: string | null; message?: string };
export function playerCheckOutcome(fields: { key: string }[], r: PlayerCheck | null): "skip" | "verified" | "unsupported" | "blocked" {
  if (fields.length === 0) return "skip";            // nothing to verify
  if (r?.ok && r.can_pay) return "verified";
  if (r && !r.ok && UNSUPPORTED.test(String(r.message || ""))) return "unsupported";
  return "blocked";                                   // not found, can_pay false, or lookup unreachable
}

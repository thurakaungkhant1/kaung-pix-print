export const KGAMESHOP_PRODUCTS_URL = "https://study.kaungcomputer.com/api/kgameshop/products";

export interface KGameShopProduct {
  product_id: string;
  name: string;
  price_usd: number;
  is_bundle?: boolean;
  bundle_summary?: string;
}

// Retain the product identity for existing orders, but stop treating it as a manual override.
export function automaticKgPackage(product: KGameShopProduct, rate: number) {
  const price = Math.round(product.price_usd * rate);
  if (!Number.isFinite(rate) || rate <= 0 || !Number.isFinite(price) || price <= 0) {
    throw new Error("A valid MMK rate and VPS price are required");
  }
  return { kgameshop_region: "auto", price, cost_price: price, name: product.name };
}

// Account-field schema comes from the server (kgameshop-order ?schema=<game>); never hardcode it here.
export type KgOption = { value: string; label: string };
export type KgField = { key: string; label: string; placeholder?: string; type?: string; required?: boolean; options?: KgOption[] };

// Field metadata exactly as the VPS /products response gives it. null = the response had no `fields` array.
export function normalizeKgFields(raw: unknown): KgField[] | null {
  if (!Array.isArray(raw)) return null;
  return raw
    .filter((f: any) => f && typeof f.key === "string" && f.key)
    .map((f: any) => ({
      key: f.key,
      label: String(f.label || f.key),
      type: f.type ? String(f.type) : undefined,
      placeholder: f.placeholder ? String(f.placeholder) : undefined,
      required: f.required !== false,
      options: Array.isArray(f.options)
        ? f.options.map((o: any) =>
            o && typeof o === "object"
              ? { value: String(o.value ?? o.id ?? o.key ?? ""), label: String(o.label ?? o.name ?? o.value ?? "") }
              : { value: String(o), label: String(o) })
        : undefined,
    }));
}

// API fields win; a missing/null list falls back to the legacy schema; an explicit [] means no inputs.
export const resolveKgFields = (api: KgField[] | null | undefined, legacy: KgField[] | null | undefined): KgField[] | null =>
  Array.isArray(api) ? api : legacy ?? null;

export const kgMissingField = (fields: KgField[], values: Record<string, string>) =>
  fields.find((f) => f.required !== false && !(values[f.key] || "").trim());

// Values keyed by the API field key, plus the positional player_id/server_id the order function already accepts.
export function kgFieldPayload(fields: KgField[], values: Record<string, string>) {
  const out = Object.fromEntries(fields.map((f) => [f.key, (values[f.key] || "").trim()]));
  const ordered = fields.map((f) => out[f.key]);
  return {
    fields: out,
    player_id: out.player_id || out.user_id || ordered[0] || undefined,
    server_id: out.server_id || out.zone_id || ordered[1] || undefined,
  };
}
export type KgSchema = { game: string; fields: KgField[]; verified: boolean };

const schemaCache = new Map<string, Promise<KgSchema>>();
export function fetchKgSchema(game: string): Promise<KgSchema> {
  if (!schemaCache.has(game)) {
    const base = import.meta.env.VITE_SUPABASE_URL;
    const p = fetch(`${base}/functions/v1/kgameshop-order?schema=${encodeURIComponent(game)}`, {
      headers: { apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY },
    })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then((d) => ({ game, fields: Array.isArray(d.fields) ? d.fields : [], verified: !!d.verified }));
    p.catch(() => schemaCache.delete(game));
    schemaCache.set(game, p);
  }
  return schemaCache.get(game)!;
}

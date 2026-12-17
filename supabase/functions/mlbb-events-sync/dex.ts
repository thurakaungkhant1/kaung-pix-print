// MLBBDex cache: copies the public MLBBDex events, latest skins and hero names
// into the mlbb_dex_* tables. The app reads only those tables, never MLBBDex.
// Nothing is invented here: a field the API does not send stays null.
import type { SupabaseClient } from "npm:@supabase/supabase-js@2";

const BASE = "https://mlbbdex.com/api/v1";
const str = (v: unknown, max = 300): string | null =>
  typeof v === "string" && v.trim() ? v.trim().slice(0, max) : null;
const iso = (v: unknown): string | null => {
  const s = str(v, 40);
  if (!s) return null;
  const t = Date.parse(s);
  return Number.isNaN(t) ? null : new Date(t).toISOString();
};
const httpsUrl = (v: unknown): string | null => {
  const s = str(v, 500);
  return s && /^https:\/\//i.test(s) ? s : null;
};

export type DexEventRow = {
  id: string; name: string; kind: string; hero: string | null; hero_name: string | null; skin: string | null;
  starts_at: string | null; ends_at: string | null; image_url: string | null; link: string | null; last_seen_at: string;
};
export type DexSkinRow = {
  id: string; hero: string; hero_name: string | null; name: string; release: string | null; release_date: string | null;
  rarity: string | null; series: string | null; image_url: string | null; last_seen_at: string;
};

export function mapDexEvent(raw: unknown, heroes: Record<string, string>, now: string): DexEventRow | null {
  const r = (raw ?? {}) as Record<string, unknown>;
  const name = str(r.name, 200), kind = str(r.kind, 40)?.toLowerCase() ?? null;
  if (!name || !kind) return null;
  const hero = str(r.hero, 60), skin = str(r.skin, 120);
  let starts_at = iso(r.start), ends_at = iso(r.end);
  if (starts_at && ends_at && Date.parse(ends_at) < Date.parse(starts_at)) { starts_at = null; ends_at = null; }
  const key = [kind, hero ?? "", skin ?? name, (starts_at ?? "").slice(0, 10)].join("|").toLowerCase().replace(/\s+/g, "-");
  return {
    id: key, name, kind, hero, hero_name: hero ? heroes[hero] ?? null : null, skin,
    starts_at, ends_at, image_url: httpsUrl(r.image), link: httpsUrl(r.link), last_seen_at: now,
  };
}

export function mapDexSkin(raw: unknown, heroes: Record<string, string>, now: string): DexSkinRow | null {
  const r = (raw ?? {}) as Record<string, unknown>;
  const id = str(r.id, 40), hero = str(r.hero, 60), name = str(r.name, 120);
  if (!id || !hero || !name) return null;
  const rel = str(r.release, 20);
  const release = rel && /^\d{4}(-\d{2}(-\d{2})?)?$/.test(rel) ? rel : null;
  return {
    id: `${hero}:${id}`, hero, hero_name: heroes[hero] ?? null, name, release,
    release_date: release && release.length === 10 && !Number.isNaN(Date.parse(release)) ? release : null,
    rarity: str(r.rarity, 40), series: str(r.series, 80), image_url: httpsUrl(r.image), last_seen_at: now,
  };
}

async function getJson(path: string): Promise<{ data: unknown[]; source?: Record<string, unknown> }> {
  const res = await fetch(`${BASE}${path}`, { headers: { Accept: "application/json" }, signal: AbortSignal.timeout(20_000) });
  if (!res.ok) throw new Error(`MLBBDex ${path.split("?")[0]} answered ${res.status}`);
  const body = await res.json();
  if (!body || !Array.isArray(body.data)) throw new Error(`MLBBDex ${path.split("?")[0]} sent an unexpected format`);
  return body;
}

export async function syncDex(db: SupabaseClient) {
  const now = new Date().toISOString();
  try {
    const [ev, sk, he] = await Promise.all([
      getJson("/events?locale=en"),
      getJson("/skins?limit=100"),
      getJson("/heroes").catch(() => ({ data: [] as unknown[] })), // hero names are optional
    ]);
    const heroes: Record<string, string> = {};
    for (const h of he.data as Array<Record<string, unknown>>) {
      const slug = str(h?.slug, 60), name = str(h?.name, 80);
      if (slug && name) heroes[slug] = name;
    }
    const events = ev.data.map((r) => mapDexEvent(r, heroes, now)).filter((r): r is DexEventRow => !!r);
    const skins = sk.data.map((r) => mapDexSkin(r, heroes, now)).filter((r): r is DexSkinRow => !!r);
    // Upsert only: past events and older skins stay as history.
    if (events.length) {
      const { error } = await db.from("mlbb_dex_events").upsert(events, { onConflict: "id" });
      if (error) throw new Error(`save events: ${error.message}`);
    }
    if (skins.length) {
      const { error } = await db.from("mlbb_dex_skins").upsert(skins, { onConflict: "id" });
      if (error) throw new Error(`save skins: ${error.message}`);
    }
    const src = (ev.source ?? sk.source ?? {}) as Record<string, unknown>;
    await db.from("mlbb_dex_sync_state").update({
      status: "success", last_attempt_at: now, last_success_at: now, last_error: null,
      events_count: events.length, skins_count: skins.length,
      source_name: str(src.name, 120), source_url: httpsUrl(src.url), source_license: str(src.license, 60),
    }).eq("id", true);
    return { ok: true, events: events.length, skins: skins.length };
  } catch (e) {
    const msg = (e instanceof Error ? e.message : String(e)).slice(0, 200);
    console.error("mlbb dex sync failed", msg);
    await db.from("mlbb_dex_sync_state").update({ status: "error", last_attempt_at: now, last_error: msg }).eq("id", true);
    return { ok: false, error: msg };
  }
}

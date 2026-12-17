// View model for the MLBB Events Center page: merges admin-approved events
// (mlbb_events) with the cached MLBBDex data (mlbb_dex_*). Nothing is invented:
// a missing date stays missing and shows no countdown.
import { eventStatus, formatYangonDate, sortEvents, YANGON_TZ, type EventStatus, type MlbbEvent } from "@/lib/mlbbEvents";

export type DexEvent = {
  id: string; name: string; kind: string; hero: string | null; hero_name: string | null; skin: string | null;
  starts_at: string | null; ends_at: string | null; image_url: string | null; link: string | null;
};
export type DexSkin = {
  id: string; hero: string; hero_name: string | null; name: string; release: string | null; release_date: string | null;
  rarity: string | null; series: string | null; image_url: string | null;
};
export type DexSyncState = {
  status: "never" | "success" | "error"; last_attempt_at: string | null; last_success_at: string | null;
  events_count: number; skins_count: number; source_name: string | null; source_url: string | null; source_license: string | null;
};

/** confirmed = admin-verified official announcement; expected = not started and not officially confirmed; community = from the community wiki. */
export type Trust = "confirmed" | "expected" | "community";

export type CenterEvent = {
  id: string;
  origin: "official" | "dex";
  title: string;
  category: string;
  description: string | null;
  image: string | null;
  starts_at: string | null;
  ends_at: string | null;
  /** MLBBDex gives whole days in UTC, so these are shown as dates without a clock time. */
  dateOnly: boolean;
  trust: Trust;
  hero: string | null;
  heroName: string | null;
  skin: string | null;
  sourceName: string | null;
  sourceUrl: string | null;
  official?: MlbbEvent;
};

const CATEGORY_LABELS: Record<string, string> = {
  skins: "Skins", starlight: "Starlight", collector: "Collector", diamond: "Diamond Event", recharge: "Recharge",
  collab: "Collaboration", special: "Special Event", esports: "Esports", skin_release: "Skin release",
};
/** Unknown kinds from the API are shown as sent (title-cased), never renamed to a guessed category. */
export const centerCategoryLabel = (k: string) =>
  CATEGORY_LABELS[k] ?? k.replace(/[_-]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

/** "suyou" -> "Suyou" when the API sent no display name. */
export const heroLabel = (slug: string | null, name?: string | null) =>
  name || (slug ? slug.replace(/[-_]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()) : null);

export const heroIconUrl = (slug: string) => `https://mlbbdex.com/visuels/heros/${encodeURIComponent(slug)}/icone.webp`;

export function fromOfficial(e: MlbbEvent, now = Date.now()): CenterEvent {
  const started = e.starts_at ? Date.parse(e.starts_at) <= now : false;
  return {
    id: e.id, origin: "official", title: e.title, category: e.category, description: e.description,
    image: e.image_url && e.image_permitted ? e.image_url : null,
    starts_at: e.starts_at, ends_at: e.ends_at, dateOnly: false,
    trust: e.verification === "verified" ? "confirmed" : started ? "community" : "expected",
    hero: null, heroName: null, skin: null, sourceName: e.source_name, sourceUrl: e.source_url, official: e,
  };
}

export function fromDex(e: DexEvent, now = Date.now()): CenterEvent {
  const started = e.starts_at ? Date.parse(e.starts_at) <= now : false;
  return {
    id: `dex-${e.id}`, origin: "dex", title: e.name, category: e.kind, description: null, image: e.image_url,
    starts_at: e.starts_at, ends_at: e.ends_at, dateOnly: true,
    trust: started ? "community" : "expected",
    hero: e.hero, heroName: heroLabel(e.hero, e.hero_name), skin: e.skin, sourceName: "MLBBDex", sourceUrl: e.link,
  };
}

export function mergeEvents(official: MlbbEvent[], dex: DexEvent[], now = Date.now()): CenterEvent[] {
  return sortEvents([...official.map((e) => fromOfficial(e, now)), ...dex.map((e) => fromDex(e, now))], now);
}

export type EventSort = "soonest" | "latest" | "name";
export function sortCenterEvents(list: CenterEvent[], sort: EventSort, now = Date.now()): CenterEvent[] {
  if (sort === "name") return [...list].sort((a, b) => a.title.localeCompare(b.title));
  if (sort === "latest") return [...list].sort((a, b) => Date.parse(b.starts_at ?? "0") - Date.parse(a.starts_at ?? "0"));
  return sortEvents(list, now);
}

const utcDate = new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", day: "numeric", month: "short", year: "numeric" });
const utcMonth = new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", month: "long", year: "numeric" });
const dayKeyFmt = (tz: string) => new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" });
const utcKey = dayKeyFmt("UTC"), yangonKey = dayKeyFmt(YANGON_TZ);

export const formatDay = (iso: string, dateOnly: boolean) => (dateOnly ? utcDate.format(new Date(iso)) : formatYangonDate(iso));
/** Calendar day (YYYY-MM-DD) an instant falls on: UTC for date-only data, Myanmar time otherwise. */
export const dayKey = (iso: string, dateOnly: boolean) => (dateOnly ? utcKey : yangonKey).format(new Date(iso));
export const todayKey = (now = Date.now()) => yangonKey.format(new Date(now));

export function formatEventRange(e: Pick<CenterEvent, "starts_at" | "ends_at" | "dateOnly">): string | null {
  if (e.starts_at && e.ends_at) return `${formatDay(e.starts_at, e.dateOnly)} – ${formatDay(e.ends_at, e.dateOnly)}`;
  if (e.starts_at) return `From ${formatDay(e.starts_at, e.dateOnly)}`;
  if (e.ends_at) return `Until ${formatDay(e.ends_at, e.dateOnly)}`;
  return null;
}

/** "2026-11" -> "November 2026", "2026-10-16" -> "16 Oct 2026", anything else -> null. */
export function releaseLabel(release: string | null): string | null {
  if (!release) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(release)) return utcDate.format(new Date(`${release}T00:00:00Z`));
  if (/^\d{4}-\d{2}$/.test(release)) return utcMonth.format(new Date(`${release}-01T00:00:00Z`));
  return /^\d{4}$/.test(release) ? release : null;
}
export const monthLabel = (ym: string) => utcMonth.format(new Date(`${ym}-01T00:00:00Z`));
export const isMonthKey = (v: string | null): v is string => !!v && /^\d{4}-(0[1-9]|1[0-2])$/.test(v);
export function shiftMonth(ym: string, by: number): string {
  const [y, m] = ym.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + by, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

/** Day-granular countdown text for date-only events; null when there is no valid date to count to. */
export function dayCountdown(e: Pick<CenterEvent, "starts_at" | "ends_at">, now = Date.now()): string | null {
  const s = eventStatus(e, now);
  const target = s === "upcoming" ? e.starts_at : s === "live" ? e.ends_at : null;
  if (!target) return null;
  const days = Math.floor((Date.parse(target) - now) / 864e5);
  const word = s === "upcoming" ? "Starts" : "Ends";
  return days <= 0 ? `${word} today` : days === 1 ? `${word} tomorrow` : `${word} in ${days} days`;
}

export const isStarlightSeries = (series: string | null) => !!series && /star\s*light/i.test(series);

export type CalendarItem =
  | { type: "event"; key: string; label: string; category: string; event: CenterEvent }
  | { type: "skin"; key: string; label: string; category: "skin_release"; skin: DexSkin };

/** Weeks (Mon–Sun) of a month; null = a cell outside the month. */
export function monthGrid(ym: string): Array<Array<string | null>> {
  const [y, m] = ym.split("-").map(Number);
  const first = new Date(Date.UTC(y, m - 1, 1));
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const lead = (first.getUTCDay() + 6) % 7;
  const cells: Array<string | null> = Array(lead).fill(null);
  for (let d = 1; d <= days; d++) cells.push(`${ym}-${String(d).padStart(2, "0")}`);
  while (cells.length % 7) cells.push(null);
  return Array.from({ length: cells.length / 7 }, (_, i) => cells.slice(i * 7, i * 7 + 7));
}

/** Items per day for one month. Events without a start date are left out; skins need an exact release day. */
export function calendarItems(ym: string, events: CenterEvent[], skins: DexSkin[]): Record<string, CalendarItem[]> {
  const out: Record<string, CalendarItem[]> = {};
  const push = (day: string, item: CalendarItem) => { (out[day] ??= []).push(item); };
  for (const week of monthGrid(ym)) for (const day of week) {
    if (!day) continue;
    for (const e of events) {
      if (!e.starts_at) continue;
      const from = dayKey(e.starts_at, e.dateOnly);
      const to = e.ends_at ? dayKey(e.ends_at, e.dateOnly) : from;
      if (day >= from && day <= to) push(day, { type: "event", key: e.id, label: e.title, category: e.category, event: e });
    }
    for (const s of skins) {
      if (s.release_date === day) push(day, { type: "skin", key: `skin-${s.id}`, label: `${s.name} (${heroLabel(s.hero, s.hero_name)})`, category: "skin_release", skin: s });
    }
  }
  return out;
}

export type SkinSort = "newest" | "oldest" | "name";
export function sortSkins(list: DexSkin[], sort: SkinSort): DexSkin[] {
  const rel = (s: DexSkin) => s.release ?? "";
  if (sort === "name") return [...list].sort((a, b) => a.name.localeCompare(b.name));
  return [...list].sort((a, b) => (sort === "newest" ? rel(b).localeCompare(rel(a)) : rel(a).localeCompare(rel(b))) || a.id.localeCompare(b.id));
}

/** Next daily update: the backend job runs every day at 00:30 UTC (07:00 Myanmar time). */
export function nextScheduledUpdate(now = Date.now()): string {
  const d = new Date(now);
  const next = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 0, 30);
  return new Date(next > now ? next : next + 864e5).toISOString();
}

export type SyncHealth = "ok" | "stale" | "error" | "never";
export function syncHealth(s: DexSyncState | null | undefined, now = Date.now()): SyncHealth {
  if (!s || !s.last_success_at) return s?.status === "error" ? "error" : "never";
  if (s.status === "error") return "error";
  return now - Date.parse(s.last_success_at) > 48 * 3600e3 ? "stale" : "ok";
}

export type { EventStatus };

/**
 * Seasonal Effects rules: which decorative theme shows today.
 * Dates are always read in Myanmar time (Asia/Yangon). Festival dates are
 * entered by an admin for each year — nothing here assumes a festival falls
 * on the same days every year.
 */

export const SEASONAL_THEMES = ["normal", "rain", "snow", "thingyan", "thadingyut", "tazaungdaing", "new_year"] as const;
export type SeasonalTheme = (typeof SEASONAL_THEMES)[number];

export const FESTIVALS = ["thingyan", "new_year", "thadingyut", "tazaungdaing"] as const;
export type FestivalId = (typeof FESTIVALS)[number];

export const INTENSITIES = ["low", "medium", "high"] as const;
export type Intensity = (typeof INTENSITIES)[number];

export const THEME_LABELS: Record<SeasonalTheme, string> = {
  normal: "Normal",
  rain: "Rain",
  snow: "Snow",
  thingyan: "Thingyan",
  thadingyut: "Thadingyut",
  tazaungdaing: "Tazaungdaing",
  new_year: "Myanmar New Year",
};

/** Full calendar dates, "YYYY-MM-DD". Empty means "not set for this year". */
export type DateRange = { start: string; end: string };
/** Recurring month-day window, "MM-DD"; may wrap over the new year. */
export type SeasonRange = { start: string; end: string };

export interface SeasonalSettings {
  enabled: boolean;
  mode: "auto" | "manual";
  manualTheme: SeasonalTheme;
  intensity: Intensity;
  seasons: { rain: SeasonRange; snow: SeasonRange };
  festivals: Record<FestivalId, DateRange>;
}

export const DEFAULT_SEASONAL_SETTINGS: SeasonalSettings = {
  enabled: true,
  mode: "auto",
  manualTheme: "normal",
  intensity: "medium",
  // Myanmar rainy season and cool season; admins can change both.
  seasons: { rain: { start: "06-01", end: "10-31" }, snow: { start: "11-01", end: "02-29" } },
  festivals: {
    thingyan: { start: "", end: "" },
    new_year: { start: "", end: "" },
    thadingyut: { start: "", end: "" },
    tazaungdaing: { start: "", end: "" },
  },
};

const DATE_RE = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
const MD_RE = /^(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
const pick = <T extends string>(value: unknown, allowed: readonly T[], fallback: T): T =>
  allowed.includes(value as T) ? (value as T) : fallback;
const fullDate = (value: unknown) => (typeof value === "string" && DATE_RE.test(value) ? value : "");
const monthDay = (value: unknown, fallback: string) => (typeof value === "string" && MD_RE.test(value) ? value : fallback);

/** Turn whatever was stored into complete, safe settings. */
export const normalizeSeasonalSettings = (raw: unknown): SeasonalSettings => {
  const d = DEFAULT_SEASONAL_SETTINGS;
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, any>;
  const festivals = {} as Record<FestivalId, DateRange>;
  for (const id of FESTIVALS) {
    festivals[id] = { start: fullDate(r.festivals?.[id]?.start), end: fullDate(r.festivals?.[id]?.end) };
  }
  return {
    enabled: typeof r.enabled === "boolean" ? r.enabled : d.enabled,
    mode: pick(r.mode, ["auto", "manual"] as const, d.mode),
    manualTheme: pick(r.manualTheme, SEASONAL_THEMES, d.manualTheme),
    intensity: pick(r.intensity, INTENSITIES, d.intensity),
    seasons: {
      rain: { start: monthDay(r.seasons?.rain?.start, d.seasons.rain.start), end: monthDay(r.seasons?.rain?.end, d.seasons.rain.end) },
      snow: { start: monthDay(r.seasons?.snow?.start, d.seasons.snow.start), end: monthDay(r.seasons?.snow?.end, d.seasons.snow.end) },
    },
    festivals,
  };
};

/** Today's date in Myanmar, as "YYYY-MM-DD". */
export const yangonDateKey = (now: Date | number = Date.now()): string => {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Yangon", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date(now));
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
};

const inFestival = (range: DateRange, day: string) => !!range.start && !!range.end && range.start <= day && day <= range.end;
const inSeason = (range: SeasonRange, md: string) =>
  range.start <= range.end ? range.start <= md && md <= range.end : md >= range.start || md <= range.end;

/** The theme automatic mode picks: a running festival first, then the season, then Normal. */
export const autoTheme = (settings: SeasonalSettings, now: Date | number = Date.now()): SeasonalTheme => {
  const day = yangonDateKey(now);
  for (const id of FESTIVALS) if (inFestival(settings.festivals[id], day)) return id;
  const md = day.slice(5);
  if (inSeason(settings.seasons.rain, md)) return "rain";
  if (inSeason(settings.seasons.snow, md)) return "snow";
  return "normal";
};

/** The theme customers see right now, or null when effects are switched off. */
export const resolveSeasonalTheme = (settings: SeasonalSettings, now: Date | number = Date.now()): SeasonalTheme | null => {
  if (!settings.enabled) return null;
  return settings.mode === "manual" ? settings.manualTheme : autoTheme(settings, now);
};

/** Problems that must be fixed before saving; empty when the settings are fine. */
export const seasonalSettingsErrors = (settings: SeasonalSettings): string[] => {
  const errors: string[] = [];
  for (const id of FESTIVALS) {
    const { start, end } = settings.festivals[id];
    if (!start !== !end) errors.push(`${THEME_LABELS[id]}: set both the start and end date, or leave both empty.`);
    else if (start && end && start > end) errors.push(`${THEME_LABELS[id]}: the end date is before the start date.`);
  }
  return errors;
};

/** Particles per theme and intensity — kept small for low-end Android phones. */
export const PARTICLE_COUNTS: Record<SeasonalTheme, Record<Intensity, number>> = {
  normal: { low: 4, medium: 7, high: 10 },
  rain: { low: 14, medium: 24, high: 36 },
  snow: { low: 10, medium: 18, high: 28 },
  thingyan: { low: 10, medium: 16, high: 24 },
  thadingyut: { low: 12, medium: 20, high: 30 },
  tazaungdaing: { low: 10, medium: 16, high: 24 },
  new_year: { low: 9, medium: 15, high: 22 },
};

export const SEASONAL_OPT_OUT_KEY = "kaung_seasonal_effects_off";
export const SEASONAL_CACHE_KEY = "kaung_seasonal_effects_cache_v1";

import { describe, expect, it } from "vitest";
import { DEFAULT_SEASONAL_SETTINGS, autoTheme, normalizeSeasonalSettings, resolveSeasonalTheme, seasonalSettingsErrors, yangonDateKey, type SeasonalSettings } from "./seasonalEffects";

const base = (patch: Partial<SeasonalSettings> = {}): SeasonalSettings => ({ ...normalizeSeasonalSettings({}), ...patch });
const at = (iso: string) => Date.parse(iso);

describe("Seasonal effects rules", () => {
  it("reads today's date in Myanmar time, not UTC", () => {
    // 18:00 UTC on 31 May is already 00:30 on 1 June in Yangon.
    expect(yangonDateKey(at("2027-05-31T18:00:00Z"))).toBe("2027-06-01");
    expect(yangonDateKey(at("2027-05-31T17:00:00Z"))).toBe("2027-05-31");
  });
  it("picks rain in the rainy season, snow in the cool season and normal otherwise", () => {
    expect(autoTheme(base(), at("2027-07-15T06:00:00Z"))).toBe("rain");
    expect(autoTheme(base(), at("2026-12-21T06:00:00Z"))).toBe("snow");
    expect(autoTheme(base(), at("2027-01-10T06:00:00Z"))).toBe("snow");
    expect(autoTheme(base(), at("2027-03-20T06:00:00Z"))).toBe("normal");
  });
  it("gives a running festival priority over the season", () => {
    const s = base({ festivals: { ...DEFAULT_SEASONAL_SETTINGS.festivals, thadingyut: { start: "2027-10-14", end: "2027-10-16" } } });
    expect(autoTheme(s, at("2027-10-15T06:00:00Z"))).toBe("thadingyut");
    expect(autoTheme(s, at("2027-10-17T06:00:00Z"))).toBe("rain");
  });
  it("does not repeat a festival in another year", () => {
    const s = base({ festivals: { ...DEFAULT_SEASONAL_SETTINGS.festivals, thingyan: { start: "2027-04-13", end: "2027-04-16" } } });
    expect(autoTheme(s, at("2027-04-14T06:00:00Z"))).toBe("thingyan");
    expect(autoTheme(s, at("2028-04-14T06:00:00Z"))).toBe("normal");
  });
  it("shows no festival until an admin sets its dates", () => {
    expect(autoTheme(base(), at("2027-04-14T06:00:00Z"))).toBe("normal");
  });
  it("uses the chosen theme in manual mode and nothing when switched off", () => {
    expect(resolveSeasonalTheme(base({ mode: "manual", manualTheme: "tazaungdaing" }), at("2027-07-15T06:00:00Z"))).toBe("tazaungdaing");
    expect(resolveSeasonalTheme(base({ enabled: false, mode: "manual", manualTheme: "rain" }))).toBeNull();
  });
  it("falls back to safe defaults for missing or broken stored values", () => {
    const s = normalizeSeasonalSettings({ mode: "weird", intensity: 9, festivals: { thingyan: { start: "13/04/2027", end: "2027-04-16" } } });
    expect(s.mode).toBe("auto");
    expect(s.intensity).toBe("medium");
    expect(s.festivals.thingyan).toEqual({ start: "", end: "2027-04-16" });
  });
  it("rejects half-filled or reversed festival dates", () => {
    const f = DEFAULT_SEASONAL_SETTINGS.festivals;
    expect(seasonalSettingsErrors(base())).toEqual([]);
    expect(seasonalSettingsErrors(base({ festivals: { ...f, thingyan: { start: "2027-04-13", end: "" } } }))).toHaveLength(1);
    expect(seasonalSettingsErrors(base({ festivals: { ...f, new_year: { start: "2027-04-18", end: "2027-04-17" } } }))).toHaveLength(1);
  });
});

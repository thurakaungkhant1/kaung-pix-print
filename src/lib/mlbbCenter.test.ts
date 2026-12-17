import { describe, expect, it } from "vitest";
import { calendarItems, dayCountdown, fromDex, monthGrid, nextScheduledUpdate, releaseLabel, shiftMonth, syncHealth, formatEventRange, type DexEvent, type DexSkin } from "./mlbbCenter";

const starlight: DexEvent = {
  id: "starlight|suyou|frostblade-duelist|2026-12-01", name: "StarLight skin: Frostblade Duelist (Suyou)", kind: "starlight",
  hero: "suyou", hero_name: null, skin: "Frostblade Duelist",
  starts_at: "2026-12-01T00:00:00.000Z", ends_at: "2026-12-31T23:59:59.999Z", image_url: null, link: null,
};
const now = Date.parse("2026-12-17T07:30:00Z");

describe("MLBB Events Center rules", () => {
  it("shows MLBBDex month dates as plain days, not shifted into the next month", () => {
    expect(formatEventRange(fromDex(starlight, now))).toBe("1 Dec 2026 – 31 Dec 2026");
  });
  it("labels a started community event as community data and a future one as expected", () => {
    expect(fromDex(starlight, now).trust).toBe("community");
    expect(fromDex(starlight, Date.parse("2026-11-20T00:00:00Z")).trust).toBe("expected");
  });
  it("gives no countdown when there are no dates", () => {
    expect(dayCountdown({ starts_at: null, ends_at: null }, now)).toBeNull();
    expect(dayCountdown(starlight, now)).toBe("Ends in 14 days");
  });
  it("never turns a month-only release into a fake day", () => {
    expect(releaseLabel("2026-11")).toBe("November 2026");
    expect(releaseLabel("2026-10-16")).toBe("16 Oct 2026");
    expect(releaseLabel("soon")).toBeNull();
  });
  it("places events on every day they run and skins only on an exact release day", () => {
    const skins: DexSkin[] = [
      { id: "a", hero: "zilong", hero_name: "Zilong", name: "Ascendant of Flame", release: "2026-12-05", release_date: "2026-12-05", rarity: null, series: null, image_url: null },
      { id: "b", hero: "bruno", hero_name: null, name: "The Purifier", release: "2026-12", release_date: null, rarity: null, series: null, image_url: null },
    ];
    const map = calendarItems("2026-12", [fromDex(starlight, now)], skins);
    expect(map["2026-12-01"]).toHaveLength(1);
    expect(map["2026-12-31"]).toHaveLength(1);
    expect(map["2026-12-05"].map((i) => i.type)).toEqual(["event", "skin"]);
    expect(Object.values(map).flat().filter((i) => i.type === "skin")).toHaveLength(1);
  });
  it("builds Monday-first weeks and moves across years", () => {
    expect(monthGrid("2026-12")[0]).toEqual([null, "2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04", "2026-12-05", "2026-12-06"]);
    expect(shiftMonth("2026-12", 1)).toBe("2027-01");
    expect(shiftMonth("2027-01", -1)).toBe("2026-12");
  });
  it("reports the next daily update at 00:30 UTC and flags old or failed data", () => {
    expect(nextScheduledUpdate(now)).toBe("2026-12-18T00:30:00.000Z");
    expect(nextScheduledUpdate(Date.parse("2026-12-17T00:10:00Z"))).toBe("2026-12-17T00:30:00.000Z");
    const base = { last_attempt_at: null, events_count: 0, skins_count: 0, source_name: null, source_url: null, source_license: null };
    expect(syncHealth({ ...base, status: "success", last_success_at: "2026-12-17T00:30:00Z" }, now)).toBe("ok");
    expect(syncHealth({ ...base, status: "success", last_success_at: "2026-12-10T00:30:00Z" }, now)).toBe("stale");
    expect(syncHealth({ ...base, status: "error", last_success_at: "2026-12-17T00:30:00Z" }, now)).toBe("error");
    expect(syncHealth({ ...base, status: "never", last_success_at: null }, now)).toBe("never");
  });
});

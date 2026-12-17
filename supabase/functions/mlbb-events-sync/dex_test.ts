import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { mapDexEvent, mapDexSkin } from "./dex.ts";

const now = "2026-12-17T00:00:00.000Z";

Deno.test("maps a real MLBBDex event without inventing fields", () => {
  const e = mapDexEvent({
    name: "StarLight skin: Frostblade Duelist (Suyou)", kind: "starlight", hero: "suyou", skin: "Frostblade Duelist",
    start: "2026-12-01T00:00:00.000Z", end: "2026-12-31T23:59:59.999Z",
    image: "https://mlbbdex.com/visuels/heros/suyou/skins/1265-frostblade-duelist.webp", link: "https://mlbbdex.com/en/events/2026-12",
  }, { suyou: "Suyou" }, now)!;
  assertEquals(e.kind, "starlight");
  assertEquals(e.hero_name, "Suyou");
  assertEquals(e.starts_at, "2026-12-01T00:00:00.000Z");
  assertEquals(e.id, "starlight|suyou|frostblade-duelist|2026-12-01");
});

Deno.test("an event without dates keeps null dates; one without a name is dropped", () => {
  assertEquals(mapDexEvent({ name: "X", kind: "collector" }, {}, now)!.starts_at, null);
  assertEquals(mapDexEvent({ kind: "collector" }, {}, now), null);
  assertEquals(mapDexEvent({ name: "X", kind: "collector", image: "javascript:alert(1)" }, {}, now)!.image_url, null);
});

Deno.test("a month-only skin release has no exact day", () => {
  const s = mapDexSkin({ hero: "bruno", id: "101210", name: "The Purifier", release: "2026-11", rarity: "Exquisite", series: "Collector" }, {}, now)!;
  assertEquals(s.release, "2026-11");
  assertEquals(s.release_date, null);
  assertEquals(mapDexSkin({ hero: "zilong", id: "1", name: "A", release: "2026-10-16" }, {}, now)!.release_date, "2026-10-16");
});

import { useMemo } from "react";
import { useSearchParams } from "react-router-dom";
import { cn } from "@/lib/utils";
import MobileLayout from "@/components/MobileLayout";
import { useMlbbEvents, useMlbbLastSync } from "@/hooks/useMlbbEvents";
import { useDexEvents, useDexSkins, useDexSyncState } from "@/hooks/useMlbbCenter";
import { eventStatus } from "@/lib/mlbbEvents";
import { isMonthKey, mergeEvents, todayKey, type CenterEvent, type DexSkin, type EventSort, type SkinSort } from "@/lib/mlbbCenter";
import MlbbEventDialog from "@/components/mlbb/MlbbEventDialog";
import CenterHero from "@/components/mlbb/center/CenterHero";
import StarlightShowcase from "@/components/mlbb/center/StarlightShowcase";
import EventsCollection, { type StatusFilter } from "@/components/mlbb/center/EventsCollection";
import LatestSkins from "@/components/mlbb/center/LatestSkins";
import EventCalendar from "@/components/mlbb/center/EventCalendar";
import DataInfo from "@/components/mlbb/center/DataInfo";
import { DexEventDialog, SkinDialog } from "@/components/mlbb/center/CenterDetails";

const STATUSES: StatusFilter[] = ["active", "live", "upcoming", "ended", "all"];
const EVENT_SORTS: EventSort[] = ["soonest", "latest", "name"];
const SKIN_SORTS: SkinSort[] = ["newest", "oldest", "name"];
const TABS = [
  { key: "starlight", label: "Starlight" }, { key: "events", label: "Events" },
  { key: "skins", label: "Skins" }, { key: "calendar", label: "Calendar" },
] as const;
type Tab = (typeof TABS)[number]["key"];
const oneOf = <T extends string>(v: string | null, list: T[], fallback: T): T => (list.includes(v as T) ? (v as T) : fallback);

const MlbbEvents = () => {
  const [params, setParams] = useSearchParams();
  const official = useMlbbEvents();
  const dexEvents = useDexEvents();
  const dexSkins = useDexSkins();
  const syncState = useDexSyncState();
  const { data: officialLastSync } = useMlbbLastSync();

  const events = useMemo(() => mergeEvents(official.data ?? [], dexEvents.data ?? []), [official.data, dexEvents.data]);
  const skins = dexSkins.data ?? [];
  const eventsLoading = official.isLoading || dexEvents.isLoading;
  // One failed source still shows the other; the error state appears only when nothing could be loaded.
  const eventsError = (official.isError || dexEvents.isError) && events.length === 0;
  // Starlight has its own section above, so it is not repeated in the events list.
  const otherEvents = useMemo(() => events.filter((e) => e.category !== "starlight"), [events]);
  const featured = events.find((e) => eventStatus(e) !== "ended") ?? null;

  // Filters, sorting, the calendar month and the open details all live in the URL.
  const set = (changes: Record<string, string | null>) =>
    setParams((prev) => {
      const next = new URLSearchParams(prev);
      for (const [k, v] of Object.entries(changes)) v === null ? next.delete(k) : next.set(k, v);
      return next;
    }, { replace: true });

  const category = params.get("cat") ?? "all";
  const status = oneOf(params.get("status"), STATUSES, "active");
  const sort = oneOf(params.get("sort"), EVENT_SORTS, "soonest");
  const rarity = params.get("rarity") ?? "all";
  const skinSort = oneOf(params.get("skins"), SKIN_SORTS, "newest");
  const month = isMonthKey(params.get("month")) ? params.get("month")! : todayKey().slice(0, 7);
  const day = params.get("day");
  // Phones show one section at a time (tabs); desktop shows them all.
  const tab = oneOf<Tab>(params.get("tab"), TABS.map((t) => t.key), "starlight");
  const pane = (key: Tab) => cn(tab !== key && "hidden", "lg:block");

  const selectedEvent = events.find((e) => e.id === params.get("event")) ?? null;
  const selectedSkin = skins.find((s) => s.id === params.get("skin")) ?? null;
  const openEvent = (e: CenterEvent) => set({ event: e.id, skin: null });
  const openSkin = (s: DexSkin) => set({ skin: s.id, event: null });

  return (
    <MobileLayout className="bg-background">
      <div className="mx-auto max-w-7xl overflow-x-clip pb-28 lg:pb-12">
        <CenterHero event={featured} loading={eventsLoading} onDetails={openEvent} />

        <div className="space-y-5 px-5 pt-4 lg:space-y-12 lg:px-8 lg:pt-10">
          <div role="tablist" aria-label="Event sections" className="grid grid-cols-4 gap-1 rounded-full border border-border bg-card p-1 lg:hidden">
            {TABS.map((t) => (
              <button
                key={t.key}
                role="tab"
                aria-selected={tab === t.key}
                onClick={() => set({ tab: t.key === "starlight" ? null : t.key })}
                className={cn("h-10 rounded-full text-xs font-bold transition-colors", tab === t.key ? "bg-primary text-primary-foreground" : "text-muted-foreground")}
              >
                {t.label}
              </button>
            ))}
          </div>
          <div className={pane("starlight")}>
            <StarlightShowcase events={events} skins={skins} loading={eventsLoading || dexSkins.isLoading} onEvent={openEvent} onSkin={openSkin} featuredId={featured?.id} />
          </div>
          <div className={pane("events")}>
          <EventsCollection
            events={otherEvents}
            loading={eventsLoading}
            error={eventsError}
            onRetry={() => { official.refetch(); dexEvents.refetch(); }}
            category={category}
            status={status}
            sort={sort}
            onCategory={(c) => set({ cat: c === "all" ? null : c })}
            onStatus={(s) => set({ status: s === "active" ? null : s })}
            onSort={(s) => set({ sort: s === "soonest" ? null : s })}
            onReset={() => set({ status: "all", cat: null })}
            onOpen={openEvent}
          />
          </div>
          <div className={pane("skins")}>
          <LatestSkins
            skins={skins}
            loading={dexSkins.isLoading}
            error={dexSkins.isError}
            onRetry={() => dexSkins.refetch()}
            rarity={rarity}
            sort={skinSort}
            onRarity={(r) => set({ rarity: r === "all" ? null : r })}
            onSort={(s) => set({ skins: s === "newest" ? null : s })}
            onOpen={openSkin}
          />
          </div>
          <div className={pane("calendar")}>
          <EventCalendar
            month={month}
            day={day}
            events={events}
            skins={skins}
            onMonth={(ym) => set({ month: ym, day: null })}
            onDay={(d) => set({ day: d })}
            onEvent={openEvent}
            onSkin={openSkin}
          />
          </div>
          <DataInfo state={syncState.data} loading={syncState.isLoading} error={syncState.isError} officialLastSync={officialLastSync} />
        </div>
      </div>

      <MlbbEventDialog event={selectedEvent?.official ?? null} onClose={() => set({ event: null })} className="border-border bg-card" />
      <DexEventDialog event={selectedEvent && !selectedEvent.official ? selectedEvent : null} onClose={() => set({ event: null })} />
      <SkinDialog skin={selectedSkin} onClose={() => set({ skin: null })} />
    </MobileLayout>
  );
};

export default MlbbEvents;

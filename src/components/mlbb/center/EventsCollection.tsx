import { useMemo } from "react";
import { CalendarClock, CalendarDays } from "lucide-react";
import { StatusBadge } from "@/components/mlbb/MlbbEventCard";
import { eventStatus } from "@/lib/mlbbEvents";
import { centerCategoryLabel, formatEventRange, sortCenterEvents, type CenterEvent, type EventSort } from "@/lib/mlbbCenter";
import { Countdown, EmptyState, ErrorState, Pill, SectionHeading, SmartImage, SortSelect, TrustBadge } from "./parts";

export type StatusFilter = "active" | "live" | "upcoming" | "ended" | "all";
const STATUS: Array<{ key: StatusFilter; label: string }> = [
  { key: "active", label: "Live & upcoming" }, { key: "live", label: "Live" }, { key: "upcoming", label: "Upcoming" },
  { key: "ended", label: "Ended" }, { key: "all", label: "All" },
];
const SORTS: Array<{ value: EventSort; label: string }> = [
  { value: "soonest", label: "Soonest first" }, { value: "latest", label: "Newest start" }, { value: "name", label: "Name A–Z" },
];

interface Props {
  events: CenterEvent[];
  loading: boolean;
  error: boolean;
  onRetry: () => void;
  category: string;
  status: StatusFilter;
  sort: EventSort;
  onCategory: (c: string) => void;
  onStatus: (s: StatusFilter) => void;
  onSort: (s: EventSort) => void;
  /** Clears status and category together (one URL update). */
  onReset: () => void;
  onOpen: (e: CenterEvent) => void;
}

const EventsCollection = ({ events, loading, error, onRetry, category, status, sort, onCategory, onStatus, onSort, onReset, onOpen }: Props) => {
  // Only categories that really have events are offered as filters.
  const categories = useMemo(() => Array.from(new Set(events.map((e) => e.category))), [events]);
  const list = useMemo(() => {
    const filtered = events.filter((e) => {
      const s = eventStatus(e);
      if (status === "active" ? s === "ended" : status !== "all" && s !== status) return false;
      return category === "all" || e.category === category;
    });
    return sortCenterEvents(filtered, sort);
  }, [events, category, status, sort]);

  return (
    <section aria-labelledby="events-heading" className="space-y-5">
      <SectionHeading
        id="events-heading"
        eyebrow="Events"
        title="Upcoming Events"
        description="Collector, collaboration, recharge and other announced events. Only categories with real entries are shown."
        action={<SortSelect label="Sort" value={sort} onChange={onSort} options={SORTS} />}
      />
      <div className="space-y-2">
        <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 scrollbar-hide lg:mx-0 lg:flex-wrap lg:px-0" role="group" aria-label="Event status">
          {STATUS.map((s) => <Pill key={s.key} active={status === s.key} onClick={() => onStatus(s.key)}>{s.label}</Pill>)}
        </div>
        {categories.length > 0 && (
          <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 scrollbar-hide lg:mx-0 lg:flex-wrap lg:px-0" role="group" aria-label="Event category">
            <Pill active={category === "all"} onClick={() => onCategory("all")}>All categories</Pill>
            {categories.map((c) => <Pill key={c} active={category === c} onClick={() => onCategory(c)}>{centerCategoryLabel(c)}</Pill>)}
          </div>
        )}
      </div>

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true">
          {Array.from({ length: 3 }).map((_, i) => <div key={i} className="h-72 animate-pulse rounded-3xl bg-card" />)}
        </div>
      ) : error ? (
        <ErrorState text="Couldn't load MLBB events." onRetry={onRetry} />
      ) : list.length === 0 ? (
        <EmptyState
          icon={CalendarClock}
          title={events.length ? "No events match these filters" : "No events announced yet"}
          text={events.length ? "Try another status or category." : "Events appear here once they are published by the data source or approved by our team. We never show placeholder events."}
          action={events.length ? <button onClick={onReset} className="h-10 rounded-full bg-primary px-5 text-sm font-bold text-primary-foreground">Show all events</button> : undefined}
        />
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
          {list.map((e) => (
            <li key={e.id}>
              <button
                onClick={() => {
                  window.__lovableEvents?.track?.("project.mlbb_event_clicked", { placement: "events_page", action: "details", category: e.category });
                  onOpen(e);
                }}
                className="group flex h-full w-full flex-col overflow-hidden rounded-3xl border border-border bg-card text-left shadow-[var(--shadow-lg)] transition-all hover:-translate-y-0.5 hover:border-primary/60"
              >
                <div className="relative">
                  <SmartImage src={e.image} alt={`${e.title} artwork`} className="aspect-video" imgClassName="object-top transition-transform duration-500 group-hover:scale-105" />
                  <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
                    <StatusBadge status={eventStatus(e)} />
                    <TrustBadge trust={e.trust} />
                  </div>
                </div>
                <div className="flex flex-1 flex-col gap-1.5 p-4">
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-highlight">{centerCategoryLabel(e.category)}</p>
                  <h3 className="line-clamp-2 font-display text-lg font-bold leading-snug">{e.title}</h3>
                  <p className="mt-auto flex items-center gap-1.5 pt-2 text-xs text-muted-foreground">
                    <CalendarDays className="h-3.5 w-3.5" aria-hidden /> {formatEventRange(e) ?? "Dates not announced"}
                  </p>
                  <Countdown event={e} />
                </div>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
};

export default EventsCollection;

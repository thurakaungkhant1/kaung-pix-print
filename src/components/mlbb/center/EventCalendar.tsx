import { useMemo } from "react";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  calendarItems, centerCategoryLabel, monthGrid, monthLabel, shiftMonth, todayKey, type CalendarItem, type CenterEvent, type DexSkin,
} from "@/lib/mlbbCenter";
import { SectionHeading } from "./parts";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const dot = (category: string) =>
  category === "starlight" ? "bg-highlight" : category === "skin_release" ? "bg-accent" : category === "collector" ? "bg-primary" : "bg-foreground/70";

interface Props {
  month: string;
  day: string | null;
  events: CenterEvent[];
  skins: DexSkin[];
  onMonth: (ym: string) => void;
  onDay: (day: string | null) => void;
  onEvent: (e: CenterEvent) => void;
  onSkin: (s: DexSkin) => void;
}

const EventCalendar = ({ month, day, events, skins, onMonth, onDay, onEvent, onSkin }: Props) => {
  const weeks = useMemo(() => monthGrid(month), [month]);
  const byDay = useMemo(() => calendarItems(month, events, skins), [month, events, skins]);
  const today = todayKey();
  const selectedDay = day && day.startsWith(month) ? day : null;

  // The list under the grid: the chosen day, or every distinct item of the month.
  const listed = useMemo(() => {
    if (selectedDay) return byDay[selectedDay] ?? [];
    const seen = new Map<string, CalendarItem>();
    for (const k of Object.keys(byDay).sort()) for (const it of byDay[k]) if (!seen.has(it.key)) seen.set(it.key, it);
    return [...seen.values()];
  }, [byDay, selectedDay]);
  const categories = useMemo(() => Array.from(new Set(Object.values(byDay).flat().map((i) => i.category))), [byDay]);
  const dayNumber = (k: string) => Number(k.slice(8));

  return (
    <section aria-labelledby="calendar-heading" className="space-y-5">
      <SectionHeading id="calendar-heading" eyebrow="Calendar" title="Event Calendar" description="Events on the days they run, and skins on their exact release day. Tap a day to see what's on." />
      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr] lg:gap-6">
        <div className="rounded-3xl border border-border bg-card p-3 lg:p-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <button onClick={() => onMonth(shiftMonth(month, -1))} aria-label="Previous month" className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-border bg-secondary transition-colors hover:border-primary/60">
              <ChevronLeft className="h-4 w-4" />
            </button>
            <p className="font-display text-lg font-bold" aria-live="polite">{monthLabel(month)}</p>
            <button onClick={() => onMonth(shiftMonth(month, 1))} aria-label="Next month" className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-border bg-secondary transition-colors hover:border-primary/60">
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
          <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
            {WEEKDAYS.map((d) => <span key={d} className="py-1">{d}</span>)}
          </div>
          <div className="mt-1 grid grid-cols-7 gap-1">
            {weeks.flat().map((k, i) => {
              if (!k) return <span key={`x${i}`} aria-hidden />;
              const items = byDay[k] ?? [];
              const cats = Array.from(new Set(items.map((it) => it.category)));
              const active = selectedDay === k;
              return (
                <button
                  key={k}
                  onClick={() => onDay(active ? null : k)}
                  aria-pressed={active}
                  aria-label={`${dayNumber(k)} ${monthLabel(month)}${items.length ? `, ${items.length} item${items.length > 1 ? "s" : ""}` : ", nothing listed"}`}
                  className={cn(
                    "flex min-h-[48px] flex-col items-center justify-start gap-1 rounded-xl border p-1.5 text-xs transition-colors lg:min-h-[64px] lg:items-start",
                    active ? "border-primary bg-primary/20" : items.length ? "border-border bg-secondary hover:border-primary/60" : "border-transparent hover:bg-secondary/60",
                    k === today && !active && "border-highlight/60",
                  )}
                >
                  <span className={cn("font-semibold tabular-nums", k === today ? "text-highlight" : items.length ? "text-foreground" : "text-muted-foreground")}>{dayNumber(k)}</span>
                  <span className="flex flex-wrap justify-center gap-0.5 lg:justify-start">
                    {cats.slice(0, 3).map((c) => <span key={c} className={cn("h-1.5 w-1.5 rounded-full", dot(c))} />)}
                  </span>
                </button>
              );
            })}
          </div>
          {categories.length > 0 && (
            <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-1.5 text-[11px] text-muted-foreground" aria-label="Calendar legend">
              {categories.map((c) => <li key={c} className="inline-flex items-center gap-1.5"><span className={cn("h-2 w-2 rounded-full", dot(c))} /> {centerCategoryLabel(c)}</li>)}
            </ul>
          )}
        </div>

        <div className="rounded-3xl border border-border bg-card p-4 lg:p-5">
          <div className="flex items-center justify-between gap-2">
            <p className="font-display text-base font-bold">{selectedDay ? `${dayNumber(selectedDay)} ${monthLabel(month)}` : `All of ${monthLabel(month)}`}</p>
            {selectedDay && <button onClick={() => onDay(null)} className="text-xs font-semibold text-highlight hover:underline">Show whole month</button>}
          </div>
          {listed.length === 0 ? (
            <div className="mt-4 flex flex-col items-center rounded-2xl border border-dashed border-border px-4 py-8 text-center">
              <CalendarDays className="h-6 w-6 text-muted-foreground" aria-hidden />
              <p className="mt-2 text-sm font-semibold">Nothing listed {selectedDay ? "on this day" : "for this month"}</p>
              <p className="mt-1 text-xs text-muted-foreground">Only events and skins with real dates appear on the calendar.</p>
            </div>
          ) : (
            <ul className="mt-3 max-h-[420px] space-y-2 overflow-y-auto pr-1">
              {listed.map((it) => (
                <li key={it.key}>
                  <button
                    onClick={() => (it.type === "event" ? onEvent(it.event) : onSkin(it.skin))}
                    className="flex w-full items-start gap-2.5 rounded-2xl border border-border bg-secondary p-3 text-left transition-colors hover:border-primary/60"
                  >
                    <span className={cn("mt-1.5 h-2 w-2 shrink-0 rounded-full", dot(it.category))} aria-hidden />
                    <span className="min-w-0">
                      <span className="block text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">{centerCategoryLabel(it.category)}</span>
                      <span className="block truncate text-sm font-semibold">{it.label}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
};

export default EventCalendar;

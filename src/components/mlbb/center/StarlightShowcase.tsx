import { CalendarDays, Star } from "lucide-react";
import { cn } from "@/lib/utils";
import { eventStatus } from "@/lib/mlbbEvents";
import {
  formatEventRange, heroLabel, isStarlightSeries, monthLabel, releaseLabel, type CenterEvent, type DexSkin,
} from "@/lib/mlbbCenter";
import { Countdown, EmptyState, SectionHeading, SmartImage } from "./parts";

const same = (a: string | null, b: string | null) => !!a && !!b && a.trim().toLowerCase() === b.trim().toLowerCase();

interface Props {
  events: CenterEvent[];
  skins: DexSkin[];
  loading: boolean;
  onEvent: (e: CenterEvent) => void;
  onSkin: (s: DexSkin) => void;
  /** The event already shown in the top banner; its card is not repeated on phones. */
  featuredId?: string | null;
}

const StarlightShowcase = ({ events, skins, loading, onEvent, onSkin, featuredId }: Props) => {
  const starlight = events.filter((e) => e.category === "starlight");
  const current = starlight.find((e) => eventStatus(e) === "live") ?? null;
  const upcoming = starlight.filter((e) => eventStatus(e) === "upcoming");
  const matched = current ? skins.find((s) => s.hero === current.hero && same(s.name, current.skin)) ?? null : null;
  const previous = skins.filter((s) => isStarlightSeries(s.series) && s.id !== matched?.id);
  const art = matched?.image_url ?? current?.image ?? null;
  const month = current?.starts_at ? monthLabel(current.starts_at.slice(0, 7)) : null;
  const release = releaseLabel(matched?.release ?? null);

  return (
    <section aria-labelledby="starlight-heading" className="space-y-3 lg:space-y-4">
      <SectionHeading id="starlight-heading" title="Monthly Starlight" />

      {loading ? (
        <div className="h-56 animate-pulse rounded-3xl bg-muted" aria-busy="true" />
      ) : current ? (
        <article className={cn(current.id === featuredId ? "hidden lg:grid" : "grid", "overflow-hidden rounded-3xl border border-border bg-card shadow-[var(--shadow-md)] sm:grid-cols-[auto_1fr]")}>
          <div className="flex items-center justify-center bg-secondary p-5">
            <SmartImage
              src={art}
              alt={`${current.skin ?? current.title} artwork`}
              fallbackLabel="Starlight artwork not available"
              className={matched ? "aspect-video w-full rounded-2xl sm:w-96" : "aspect-[3/4] w-40 rounded-2xl lg:w-48"}
            />
          </div>
          <div className="flex flex-col justify-center gap-2 p-5 lg:p-8">
            <span className="inline-flex w-fit items-center gap-1 rounded-full bg-highlight px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-highlight-foreground">
              <Star className="h-3 w-3" aria-hidden /> Starlight{month ? ` · ${month}` : ""}
            </span>
            <h3 className="font-display text-2xl font-extrabold leading-tight tracking-tight lg:text-3xl">{current.skin ?? current.title}</h3>
            {current.heroName && <p className="text-sm font-semibold text-muted-foreground">{current.heroName}</p>}
            <dl className="mt-1 space-y-1 text-sm">
              {release && <div className="flex gap-2"><dt className="text-muted-foreground">Release</dt><dd className="font-semibold">{release}</dd></div>}
              {formatEventRange(current) && (
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <dt className="sr-only">Event duration</dt>
                  <dd className="inline-flex items-center gap-1.5 font-semibold"><CalendarDays className="h-4 w-4 text-primary" aria-hidden /> {formatEventRange(current)}</dd>
                  <Countdown event={current} />
                </div>
              )}
            </dl>
            <button onClick={() => onEvent(current)} className="mt-2 h-10 w-fit rounded-full border border-primary/30 bg-primary/5 px-5 text-sm font-bold text-primary transition-colors hover:bg-primary/10">
              View details
            </button>
          </div>
        </article>
      ) : (
        <EmptyState icon={Star} title="This month's Starlight isn't listed yet" text="The Starlight skin appears here once the data source publishes it. Nothing is shown until then." />
      )}

      {(upcoming.length > 0 || previous.length > 0) && (
        <div>
          <p className="mb-2 text-sm font-semibold text-muted-foreground">{upcoming.length ? "Upcoming & previous Starlight" : "Previous Starlight"}</p>
          <ul className="-mx-5 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-2 scrollbar-hide lg:mx-0 lg:px-0" aria-label="Starlight skins">
            {upcoming.map((e) => (
              <li key={e.id} className="w-[58%] max-w-[240px] shrink-0 snap-start">
                <button onClick={() => onEvent(e)} className="group block w-full overflow-hidden rounded-2xl border border-border bg-card text-left transition-colors hover:border-primary/60">
                  <SmartImage src={e.image} alt={`${e.skin ?? e.title} artwork`} className="aspect-video" imgClassName="transition-transform duration-500 group-hover:scale-105" />
                  <div className="p-3">
                    <p className="text-[10px] font-extrabold uppercase tracking-wider text-primary">Upcoming{e.starts_at ? ` · ${monthLabel(e.starts_at.slice(0, 7))}` : ""}</p>
                    <p className="mt-0.5 truncate font-display text-sm font-bold">{e.skin ?? e.title}</p>
                    {e.heroName && <p className="truncate text-xs text-muted-foreground">{e.heroName}</p>}
                  </div>
                </button>
              </li>
            ))}
            {previous.map((s) => (
              <li key={s.id} className="w-[58%] max-w-[240px] shrink-0 snap-start">
                <button onClick={() => onSkin(s)} className="group block w-full overflow-hidden rounded-2xl border border-border bg-card text-left transition-colors hover:border-primary/60">
                  <SmartImage src={s.image_url} alt={`${s.name} artwork`} className="aspect-video" imgClassName="transition-transform duration-500 group-hover:scale-105" />
                  <div className="p-3">
                    <p className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">{releaseLabel(s.release) ?? "Previous"}</p>
                    <p className="mt-0.5 truncate font-display text-sm font-bold">{s.name}</p>
                    <p className="truncate text-xs text-muted-foreground">{heroLabel(s.hero, s.hero_name)}</p>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
};

export default StarlightShowcase;

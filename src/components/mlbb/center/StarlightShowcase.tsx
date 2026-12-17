import { CalendarDays, Star } from "lucide-react";
import { eventStatus } from "@/lib/mlbbEvents";
import {
  formatEventRange, heroLabel, isStarlightSeries, monthLabel, releaseLabel, type CenterEvent, type DexSkin,
} from "@/lib/mlbbCenter";
import { Countdown, EmptyState, SectionHeading, SmartImage, TrustBadge } from "./parts";

const same = (a: string | null, b: string | null) => !!a && !!b && a.trim().toLowerCase() === b.trim().toLowerCase();

interface Props {
  events: CenterEvent[];
  skins: DexSkin[];
  loading: boolean;
  onEvent: (e: CenterEvent) => void;
  onSkin: (s: DexSkin) => void;
}

const StarlightShowcase = ({ events, skins, loading, onEvent, onSkin }: Props) => {
  const starlight = events.filter((e) => e.category === "starlight");
  const current = starlight.find((e) => eventStatus(e) === "live") ?? null;
  const upcoming = starlight.filter((e) => eventStatus(e) === "upcoming");
  const matched = current ? skins.find((s) => s.hero === current.hero && same(s.name, current.skin)) ?? null : null;
  const previous = skins.filter((s) => isStarlightSeries(s.series) && s.id !== matched?.id);
  const art = matched?.image_url ?? current?.image ?? null;
  const month = current?.starts_at ? monthLabel(current.starts_at.slice(0, 7)) : null;
  const release = releaseLabel(matched?.release ?? null);

  return (
    <section aria-labelledby="starlight-heading" className="space-y-5">
      <SectionHeading id="starlight-heading" eyebrow="Monthly Starlight" title="Starlight Showcase" description="This month's Starlight skin, with upcoming and previous Starlight skins from the saved MLBBDex data." />

      {loading ? (
        <div className="h-72 animate-pulse rounded-[2rem] bg-card" aria-busy="true" />
      ) : current ? (
        <article className="relative overflow-hidden rounded-[2rem] border border-highlight/30 bg-card shadow-[var(--shadow-lg)]">
          <div className="pointer-events-none absolute inset-0 opacity-70" style={{ background: "radial-gradient(70% 90% at 0% 0%, hsl(var(--highlight) / 0.16), transparent 60%)" }} aria-hidden />
          <div className="relative grid gap-0 lg:grid-cols-[1.1fr_1fr]">
            <div className="relative flex items-center justify-center overflow-hidden bg-secondary p-5 lg:p-8">
              {art && <SmartImage src={art} alt="" hideOnError className="absolute inset-0 bg-transparent" imgClassName="scale-125 opacity-40 blur-2xl" />}
              <SmartImage
                src={art}
                alt={`${current.skin ?? current.title} artwork`}
                fallbackLabel="Starlight artwork not available"
                className={matched ? "aspect-video w-full rounded-2xl border border-border" : "aspect-[3/4] w-48 rounded-2xl border border-border lg:w-60"}
              />
            </div>
            <div className="flex flex-col justify-center gap-3 p-5 lg:p-10">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-highlight-foreground" style={{ background: "var(--gradient-gold)" }}>
                  <Star className="h-3 w-3" aria-hidden /> Starlight{month ? ` · ${month}` : ""}
                </span>
                <TrustBadge trust={current.trust} />
              </div>
              <div>
                <h3 className="font-display text-3xl font-black leading-tight tracking-tight lg:text-4xl">{current.skin ?? current.title}</h3>
                {current.heroName && <p className="mt-1 text-base font-semibold text-muted-foreground">{current.heroName}</p>}
              </div>
              <dl className="grid gap-2 text-sm sm:grid-cols-2">
                {month && <div className="rounded-2xl border border-border bg-background/50 p-3"><dt className="text-[11px] uppercase tracking-wider text-muted-foreground">Month</dt><dd className="mt-0.5 font-semibold">{month}</dd></div>}
                {release && <div className="rounded-2xl border border-border bg-background/50 p-3"><dt className="text-[11px] uppercase tracking-wider text-muted-foreground">Release</dt><dd className="mt-0.5 font-semibold">{release}</dd></div>}
                {formatEventRange(current) && (
                  <div className="rounded-2xl border border-border bg-background/50 p-3 sm:col-span-2">
                    <dt className="text-[11px] uppercase tracking-wider text-muted-foreground">Event duration</dt>
                    <dd className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 font-semibold">
                      <span className="inline-flex items-center gap-1.5"><CalendarDays className="h-4 w-4 text-highlight" aria-hidden /> {formatEventRange(current)}</span>
                      <Countdown event={current} />
                    </dd>
                  </div>
                )}
              </dl>
              <div>
                <button onClick={() => onEvent(current)} className="h-11 rounded-full border border-highlight/50 bg-highlight/10 px-5 text-sm font-bold text-highlight transition-colors hover:bg-highlight/20">
                  View Starlight details
                </button>
              </div>
            </div>
          </div>
        </article>
      ) : (
        <EmptyState icon={Star} title="This month's Starlight isn't listed yet" text="The Starlight skin appears here once the data source publishes it. Nothing is shown until then." />
      )}

      {(upcoming.length > 0 || previous.length > 0) && (
        <div>
          <p className="mb-3 text-xs font-bold uppercase tracking-wider text-muted-foreground">Upcoming &amp; previous Starlight</p>
          <ul className="-mx-5 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-2 scrollbar-hide lg:mx-0 lg:px-0" aria-label="Starlight skins">
            {upcoming.map((e) => (
              <li key={e.id} className="w-[72%] max-w-[300px] shrink-0 snap-start">
                <button onClick={() => onEvent(e)} className="group block w-full overflow-hidden rounded-2xl border border-highlight/40 bg-card text-left transition-colors hover:border-highlight">
                  <SmartImage src={e.image} alt={`${e.skin ?? e.title} artwork`} className="aspect-video" imgClassName="transition-transform duration-500 group-hover:scale-105" />
                  <div className="p-3">
                    <p className="text-[10px] font-extrabold uppercase tracking-wider text-highlight">Upcoming{e.starts_at ? ` · ${monthLabel(e.starts_at.slice(0, 7))}` : ""}</p>
                    <p className="mt-0.5 truncate font-display text-sm font-bold">{e.skin ?? e.title}</p>
                    {e.heroName && <p className="truncate text-xs text-muted-foreground">{e.heroName}</p>}
                  </div>
                </button>
              </li>
            ))}
            {previous.map((s) => (
              <li key={s.id} className="w-[72%] max-w-[300px] shrink-0 snap-start">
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

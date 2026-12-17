import { useState } from "react";
import { ArrowLeft, CalendarDays, Gem, Info, Sparkles } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";
import { StatusBadge } from "@/components/mlbb/MlbbEventCard";
import { eventStatus, MLBB_TOPUP_ROUTE } from "@/lib/mlbbEvents";
import { centerCategoryLabel, formatEventRange, type CenterEvent } from "@/lib/mlbbCenter";
import { Countdown, SmartImage, TrustBadge } from "./parts";

const CenterHero = ({ event, loading, onDetails }: { event: CenterEvent | null; loading: boolean; onDetails: (e: CenterEvent) => void }) => {
  const navigate = useNavigate();
  // Wide artwork fills the banner; small or portrait artwork is framed so it is never stretched.
  const [wide, setWide] = useState(false);
  const range = event ? formatEventRange(event) : null;
  return (
    <section aria-label="Featured event" className="relative isolate overflow-hidden border-b border-border bg-nav lg:mx-8 lg:mt-8 lg:rounded-[2rem] lg:border">
      {event?.image && (
        <SmartImage
          key={event.image}
          src={event.image}
          alt=""
          eager
          hideOnError
          onSize={(w, h) => setWide(w >= 900 && w / h > 1.2)}
          className="absolute inset-0 -z-10 bg-transparent"
          imgClassName={cn("object-top lg:object-center", !wide && "scale-125 opacity-50 blur-2xl")}
        />
      )}
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-background via-background/75 to-background/20 lg:bg-gradient-to-r lg:from-background lg:via-background/80 lg:to-transparent" aria-hidden />
      <div className="pointer-events-none absolute inset-0 -z-10" style={{ background: "var(--gradient-glow)" }} aria-hidden />

      <div className="relative flex min-h-[500px] flex-col justify-end gap-6 p-5 pt-6 lg:min-h-[460px] lg:flex-row lg:items-center lg:justify-between lg:p-12">
        <button onClick={() => navigate(-1)} aria-label="Back" className="absolute left-5 top-5 inline-flex h-10 w-10 items-center justify-center rounded-full border border-border bg-background/60 backdrop-blur lg:hidden">
          <ArrowLeft className="h-4 w-4" />
        </button>

        {event?.image && !wide && (
          <div className="order-first mx-auto mt-12 w-40 shrink-0 lg:order-last lg:mx-0 lg:mt-0 lg:w-56">
            <SmartImage src={event.image} alt={event.title} eager hideOnError className="aspect-[3/4] rounded-3xl border border-border shadow-[var(--shadow-lg)]" />
          </div>
        )}

        <div className="max-w-2xl">
          <h1 className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.22em] text-highlight">
            <Sparkles className="h-3.5 w-3.5" aria-hidden /> MLBB Events Center
          </h1>
          {loading ? (
            <div className="mt-4 space-y-3" aria-busy="true">
              <div className="h-9 w-3/4 animate-pulse rounded-xl bg-secondary" />
              <div className="h-4 w-1/2 animate-pulse rounded-lg bg-secondary" />
              <div className="h-11 w-40 animate-pulse rounded-full bg-secondary" />
            </div>
          ) : event ? (
            <>
              <div className="mt-3 flex flex-wrap items-center gap-1.5">
                <span className="rounded-full bg-primary px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-primary-foreground">{centerCategoryLabel(event.category)}</span>
                <StatusBadge status={eventStatus(event)} />
                <TrustBadge trust={event.trust} />
              </div>
              <p className="mt-3 font-display text-3xl font-black leading-tight tracking-tight lg:text-5xl">{event.title}</p>
              {event.description && <p className="mt-2 line-clamp-3 max-w-xl text-sm text-muted-foreground lg:text-base">{event.description}</p>}
              <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm">
                <span className="inline-flex items-center gap-1.5 text-foreground/90">
                  <CalendarDays className="h-4 w-4 text-highlight" aria-hidden /> {range ?? "Dates not announced"}
                </span>
                <Countdown event={event} className="text-sm" />
              </div>
              <div className="mt-5 flex flex-wrap gap-2">
                <button
                  onClick={() => {
                    window.__lovableEvents?.track?.("project.mlbb_event_clicked", { placement: "events_page", action: "details", category: event.category });
                    onDetails(event);
                  }}
                  className="inline-flex h-11 items-center gap-1.5 rounded-full px-6 text-sm font-bold text-primary-foreground shadow-[var(--shadow-glow)] transition-transform hover:scale-[1.02]"
                  style={{ background: "var(--gradient-primary)" }}
                >
                  <Info className="h-4 w-4" /> View Details
                </button>
                <button onClick={() => navigate(MLBB_TOPUP_ROUTE)} className="inline-flex h-11 items-center gap-1.5 rounded-full border border-border bg-background/50 px-5 text-sm font-bold backdrop-blur transition-colors hover:border-highlight/60">
                  <Gem className="h-4 w-4 text-highlight" /> Top Up Diamonds
                </button>
              </div>
            </>
          ) : (
            <>
              <p className="mt-3 font-display text-3xl font-black leading-tight tracking-tight lg:text-5xl">No live or upcoming event right now</p>
              <p className="mt-2 max-w-xl text-sm text-muted-foreground lg:text-base">New Starlight, Collector and other Mobile Legends events appear here as soon as they are announced.</p>
              <button onClick={() => navigate(MLBB_TOPUP_ROUTE)} className="mt-5 inline-flex h-11 items-center gap-1.5 rounded-full border border-border bg-background/50 px-5 text-sm font-bold backdrop-blur">
                <Gem className="h-4 w-4 text-highlight" /> Top Up Diamonds
              </button>
            </>
          )}
        </div>
      </div>
    </section>
  );
};

export default CenterHero;

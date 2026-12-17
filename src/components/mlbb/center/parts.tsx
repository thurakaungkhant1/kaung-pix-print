import { useEffect, useRef, useState } from "react";
import { AlertTriangle, BadgeCheck, ImageOff, Timer, Users } from "lucide-react";
import { cn } from "@/lib/utils";
import { LiveCountdown } from "@/components/mlbb/MlbbEventCard";
import { dayCountdown, type CenterEvent, type Trust } from "@/lib/mlbbCenter";

/** Neutral stand-in when artwork is missing or fails to load (never an unrelated picture). */
export const ArtFallback = ({ label, className }: { label?: string; className?: string }) => (
  <div className={cn("absolute inset-0 flex flex-col items-center justify-center gap-2 bg-secondary text-muted-foreground", className)}>
    <div className="absolute inset-0 opacity-25" style={{ background: "var(--gradient-primary)" }} />
    <ImageOff className="relative h-7 w-7" aria-hidden />
    <span className="relative px-3 text-center text-[11px] font-semibold">{label ?? "Artwork not available"}</span>
  </div>
);

interface SmartImageProps {
  src: string | null | undefined;
  alt: string;
  className?: string;
  imgClassName?: string;
  eager?: boolean;
  fallbackLabel?: string;
  /** When true, a missing or broken image renders nothing instead of a fallback tile. */
  hideOnError?: boolean;
  onSize?: (w: number, h: number) => void;
}

/** Lazy image with a loading skeleton and a graceful fallback, so no broken-image icon ever shows. */
export const SmartImage = ({ src, alt, className, imgClassName, eager, fallbackLabel, hideOnError, onSize }: SmartImageProps) => {
  const [state, setState] = useState<"loading" | "ok" | "error">(src ? "loading" : "error");
  const ref = useRef<HTMLImageElement>(null);
  useEffect(() => { setState(src ? "loading" : "error"); }, [src]);
  const done = (img: HTMLImageElement) => {
    if (!img.naturalWidth) return setState("error");
    setState("ok");
    onSize?.(img.naturalWidth, img.naturalHeight);
  };
  useEffect(() => { if (ref.current?.complete && src) done(ref.current); }, [src]); // eslint-disable-line react-hooks/exhaustive-deps
  if (state === "error" && hideOnError) return null;
  return (
    <div className={cn("relative overflow-hidden bg-muted", className)}>
      {state === "loading" && <div className="absolute inset-0 animate-pulse bg-secondary" aria-hidden />}
      {state === "error" ? (
        <ArtFallback label={fallbackLabel} />
      ) : (
        <img
          ref={ref}
          src={src ?? undefined}
          alt={alt}
          loading={eager ? "eager" : "lazy"}
          decoding="async"
          onLoad={(e) => done(e.currentTarget)}
          onError={() => setState("error")}
          className={cn("h-full w-full object-cover transition-opacity duration-500", state === "ok" ? "opacity-100" : "opacity-0", imgClassName)}
        />
      )}
    </div>
  );
};

const TRUST: Record<Trust, { label: string; title: string; icon: typeof BadgeCheck; cls: string }> = {
  confirmed: { label: "Confirmed", title: "Confirmed by an official announcement", icon: BadgeCheck, cls: "border-accent/40 bg-accent/15 text-foreground" },
  expected: { label: "Expected", title: "Not officially confirmed yet — dates may change", icon: AlertTriangle, cls: "border-highlight/40 bg-highlight/15 text-highlight" },
  community: { label: "Community data", title: "From the community wiki, not an official announcement", icon: Users, cls: "border-border bg-background/70 text-muted-foreground" },
};

export const TrustBadge = ({ trust, className }: { trust: Trust; className?: string }) => {
  const t = TRUST[trust];
  return (
    <span title={t.title} className={cn("inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold backdrop-blur", t.cls, className)}>
      <t.icon className="h-3 w-3" aria-hidden /> {t.label}
    </span>
  );
};

const useNow = (ms: number) => {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), ms); return () => clearInterval(t); }, [ms]);
  return now;
};

/** Countdown only when real dates exist: to the second for timed events, by day for date-only ones. */
export const Countdown = ({ event, className }: { event: CenterEvent; className?: string }) => {
  const now = useNow(60_000);
  if (event.official) return <LiveCountdown event={event.official} className={className} />;
  const text = dayCountdown(event, now);
  if (!text) return null;
  return (
    <span className={cn("inline-flex items-center gap-1 text-[11px] font-semibold", className)}>
      <Timer className="h-3.5 w-3.5 text-highlight" aria-hidden /> {text}
    </span>
  );
};

export const SectionHeading = ({ eyebrow, title, description, action, id }: { eyebrow: string; title: string; description?: string; action?: React.ReactNode; id?: string }) => (
  <div className="flex flex-wrap items-end justify-between gap-3">
    <div className="min-w-0">
      <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-highlight">{eyebrow}</p>
      <h2 id={id} className="mt-1 font-display text-2xl font-black tracking-tight lg:text-3xl">{title}</h2>
      {description && <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{description}</p>}
    </div>
    {action}
  </div>
);

export const Pill = ({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) => (
  <button
    type="button"
    onClick={onClick}
    aria-pressed={active}
    className={cn(
      "h-9 shrink-0 rounded-full border px-3.5 text-xs font-semibold transition-colors",
      active ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-muted-foreground hover:border-primary/50 hover:text-foreground",
    )}
  >
    {children}
  </button>
);

export const SortSelect = <T extends string>({ value, onChange, options, label }: { value: T; onChange: (v: T) => void; options: Array<{ value: T; label: string }>; label: string }) => (
  <label className="inline-flex items-center gap-2 text-xs text-muted-foreground">
    <span>{label}</span>
    <select
      value={value}
      onChange={(e) => onChange(e.target.value as T)}
      className="h-9 rounded-full border border-border bg-card px-3 text-xs font-semibold text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
    >
      {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  </label>
);

export const EmptyState = ({ icon: Icon, title, text, action }: { icon: React.ComponentType<{ className?: string }>; title: string; text: string; action?: React.ReactNode }) => (
  <div className="relative overflow-hidden rounded-3xl border border-dashed border-border bg-card/60 px-6 py-12 text-center">
    <div className="pointer-events-none absolute inset-0" style={{ background: "var(--gradient-glow)" }} aria-hidden />
    <div className="relative mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-border bg-secondary">
      <Icon className="h-6 w-6 text-highlight" />
    </div>
    <p className="relative mt-4 font-display text-lg font-bold">{title}</p>
    <p className="relative mx-auto mt-1 max-w-md text-sm text-muted-foreground">{text}</p>
    {action && <div className="relative mt-4">{action}</div>}
  </div>
);

export const ErrorState = ({ text, onRetry }: { text: string; onRetry: () => void }) => (
  <div role="alert" className="rounded-3xl border border-destructive/40 bg-destructive/10 px-6 py-8 text-center">
    <p className="text-sm font-semibold">{text}</p>
    <button type="button" onClick={onRetry} className="mt-3 h-10 rounded-full bg-primary px-5 text-sm font-bold text-primary-foreground">Try again</button>
  </div>
);

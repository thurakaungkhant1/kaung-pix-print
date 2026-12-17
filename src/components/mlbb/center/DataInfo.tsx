import { useState } from "react";
import { AlertTriangle, CheckCircle2, ChevronDown, Clock, Database, ExternalLink, RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatYangonDateTime } from "@/lib/mlbbEvents";
import { nextScheduledUpdate, syncHealth, type DexSyncState } from "@/lib/mlbbCenter";

const HEALTH = {
  ok: { label: "Up to date", cls: "border-primary/30 bg-primary/10 text-primary", icon: CheckCircle2 },
  stale: { label: "Update overdue", cls: "border-highlight/50 bg-highlight/20 text-foreground", icon: AlertTriangle },
  error: { label: "Last update failed", cls: "border-destructive/50 bg-destructive/15 text-foreground", icon: AlertTriangle },
  never: { label: "Not updated yet", cls: "border-border bg-secondary text-muted-foreground", icon: Clock },
} as const;

const Item = ({ icon: Icon, label, children }: { icon: React.ComponentType<{ className?: string }>; label: string; children: React.ReactNode }) => (
  <div>
    <dt className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-muted-foreground"><Icon className="h-3.5 w-3.5" /> {label}</dt>
    <dd className="mt-1 text-sm font-semibold">{children}</dd>
  </div>
);

const DataInfo = ({ state, loading, error, officialLastSync }: { state: DexSyncState | null | undefined; loading: boolean; error: boolean; officialLastSync: string | null | undefined }) => {
  const health = HEALTH[syncHealth(state)];
  const [open, setOpen] = useState(false); // phones start collapsed
  return (
    <section aria-labelledby="data-heading" className="rounded-3xl border border-border bg-card p-4 lg:p-6">
      <div className="flex items-center justify-between gap-3">
        <h2 id="data-heading" className="font-display text-sm font-bold lg:text-base">Data update information</h2>
        <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="inline-flex h-9 items-center gap-1 rounded-full border border-border px-3 text-xs font-semibold lg:hidden">
          {open ? "Hide" : "Details"} <ChevronDown className={cn("h-3.5 w-3.5 transition-transform", open && "rotate-180")} />
        </button>
      </div>
      {!loading && !error && (
        <p className={cn("mt-1 text-xs text-muted-foreground lg:hidden", open && "hidden")}>
          {state?.last_success_at ? `Updated ${formatYangonDateTime(state.last_success_at)} MMT` : "Not updated yet"} · {health.label}
        </p>
      )}
      {loading ? (
        <div className="mt-4 h-24 animate-pulse rounded-2xl bg-secondary" aria-busy="true" />
      ) : error ? (
        <p role="alert" className="mt-3 text-sm text-muted-foreground">Update information couldn't be loaded right now.</p>
      ) : (
        <dl className={cn("mt-3 gap-4 sm:grid-cols-2 lg:grid lg:grid-cols-4", open ? "grid" : "hidden")}>
          <Item icon={Database} label="Data source">
            <a href="https://mlbbdex.com/en/api-doc" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 hover:underline">MLBBDex public API <ExternalLink className="h-3 w-3" /></a>
            {state?.source_name && (
              <span className="mt-1 block text-xs font-normal text-muted-foreground">
                Data from{" "}
                {state.source_url ? <a href={state.source_url} target="_blank" rel="noopener noreferrer" className="underline hover:text-foreground">{state.source_name}</a> : state.source_name}
                {state.source_license ? ` (${state.source_license})` : ""}
              </span>
            )}
          </Item>
          <Item icon={CheckCircle2} label="Last successful update">
            {state?.last_success_at ? <>{formatYangonDateTime(state.last_success_at)} <span className="text-xs font-normal text-muted-foreground">MMT</span></> : "Not yet"}
            {state?.last_success_at && <span className="mt-1 block text-xs font-normal text-muted-foreground">{state.events_count} event{state.events_count === 1 ? "" : "s"} · {state.skins_count} skins received</span>}
          </Item>
          <Item icon={Clock} label="Next scheduled update">
            {formatYangonDateTime(nextScheduledUpdate())} <span className="text-xs font-normal text-muted-foreground">MMT</span>
            <span className="mt-1 block text-xs font-normal text-muted-foreground">Runs once a day</span>
          </Item>
          <Item icon={RefreshCw} label="Synchronization status">
            <span className={cn("inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-bold", health.cls)}><health.icon className="h-3.5 w-3.5" /> {health.label}</span>
            {state?.status === "error" && state.last_attempt_at && <span className="mt-1 block text-xs font-normal text-muted-foreground">Last attempt {formatYangonDateTime(state.last_attempt_at)} MMT</span>}
          </Item>
        </dl>
      )}
      <p className={cn("mt-4 text-xs text-muted-foreground lg:block", !open && "hidden")}>
        Community data is not an official MOONTON announcement and may change. Hero and skin names and artwork are © Moonton and their respective rights holders.
        {officialLastSync ? ` Official announcements last checked ${formatYangonDateTime(officialLastSync)} MMT.` : ""}
      </p>
    </section>
  );
};

export default DataInfo;

import { useNavigate } from "react-router-dom";
import { CalendarDays, ExternalLink, Gem } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { StatusBadge } from "@/components/mlbb/MlbbEventCard";
import { eventStatus, MLBB_TOPUP_ROUTE } from "@/lib/mlbbEvents";
import { centerCategoryLabel, formatDay, heroLabel, releaseLabel, type CenterEvent, type DexSkin } from "@/lib/mlbbCenter";
import { Countdown, SmartImage, TrustBadge } from "./parts";
import { HeroAvatar } from "./LatestSkins";

const Row = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div className="flex items-start justify-between gap-4 border-b border-border py-2 text-sm last:border-0">
    <dt className="text-muted-foreground">{label}</dt>
    <dd className="text-right font-semibold">{children}</dd>
  </div>
);

/** Details for an MLBBDex (community data) event. Admin-approved events keep their existing dialog. */
export const DexEventDialog = ({ event, onClose }: { event: CenterEvent | null; onClose: () => void }) => {
  const navigate = useNavigate();
  const status = event ? eventStatus(event) : "upcoming";
  return (
    <Dialog open={!!event} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="mlbb-center max-h-[90vh] max-w-lg overflow-y-auto border-border bg-card p-0">
        {event && (
          <>
            <div className="relative flex justify-center overflow-hidden bg-secondary p-5">
              {event.image && <SmartImage src={event.image} alt="" hideOnError className="absolute inset-0 bg-transparent" imgClassName="scale-125 opacity-40 blur-2xl" />}
              <SmartImage src={event.image} alt={`${event.title} artwork`} className="relative max-h-72 w-auto max-w-full rounded-2xl border border-border" imgClassName="max-h-72 w-auto object-contain" />
            </div>
            <div className="space-y-4 p-5 pt-1">
              <DialogHeader className="space-y-2 text-left">
                <div className="flex flex-wrap items-center gap-1.5">
                  <StatusBadge status={status} />
                  <TrustBadge trust={event.trust} />
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-highlight">{centerCategoryLabel(event.category)}</span>
                </div>
                <DialogTitle className="font-display text-xl leading-snug">{event.title}</DialogTitle>
                <DialogDescription className="text-sm">
                  {event.trust === "expected"
                    ? "Expected event from community data. It is not officially confirmed yet and may change."
                    : "From community data (Mobile Legends Wiki via MLBBDex), not an official announcement."}
                </DialogDescription>
              </DialogHeader>
              <dl className="rounded-2xl border border-border bg-background/50 px-4 py-1">
                {event.heroName && <Row label="Hero">{event.heroName}</Row>}
                {event.skin && <Row label="Skin">{event.skin}</Row>}
                <Row label="Starts">{event.starts_at ? formatDay(event.starts_at, event.dateOnly) : "Not announced"}</Row>
                <Row label="Ends">{event.ends_at ? formatDay(event.ends_at, event.dateOnly) : "Not announced"}</Row>
              </dl>
              <Countdown event={event} className="text-sm" />
              <div className="flex flex-wrap gap-2">
                {status !== "ended" && (
                  <button onClick={() => { onClose(); navigate(MLBB_TOPUP_ROUTE); }} className="inline-flex h-11 items-center gap-1.5 rounded-full px-5 text-sm font-bold text-primary-foreground" style={{ background: "var(--gradient-primary)" }}>
                    <Gem className="h-4 w-4" /> Top Up Diamonds
                  </button>
                )}
                {event.sourceUrl && (
                  <a href={event.sourceUrl} target="_blank" rel="noopener noreferrer" className="inline-flex h-11 items-center gap-1.5 rounded-full border border-border px-5 text-sm font-bold hover:border-primary/60">
                    View on {event.sourceName ?? "source"} <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
};

export const SkinDialog = ({ skin, onClose }: { skin: DexSkin | null; onClose: () => void }) => (
  <Dialog open={!!skin} onOpenChange={(o) => !o && onClose()}>
    <DialogContent className="mlbb-center max-h-[90vh] max-w-xl overflow-y-auto border-border bg-card p-0">
      {skin && (
        <>
          <SmartImage src={skin.image_url} alt={`${skin.name} artwork`} className="aspect-video w-full" />
          <div className="space-y-4 p-5 pt-1">
            <DialogHeader className="text-left">
              <div className="flex items-center gap-3">
                <HeroAvatar slug={skin.hero} name={heroLabel(skin.hero, skin.hero_name)} className="h-12 w-12 shrink-0 rounded-full border border-border" />
                <div className="min-w-0">
                  <DialogTitle className="font-display text-xl leading-snug">{skin.name}</DialogTitle>
                  <DialogDescription className="text-sm">{heroLabel(skin.hero, skin.hero_name)} skin</DialogDescription>
                </div>
              </div>
            </DialogHeader>
            <dl className="rounded-2xl border border-border bg-background/50 px-4 py-1">
              <Row label="Hero">{heroLabel(skin.hero, skin.hero_name)}</Row>
              <Row label="Rarity">{skin.rarity ?? "Not listed"}</Row>
              <Row label="Series">{skin.series ?? "Not listed"}</Row>
              <Row label="Release">
                <span className="inline-flex items-center gap-1.5"><CalendarDays className="h-3.5 w-3.5 text-highlight" aria-hidden /> {releaseLabel(skin.release) ?? "Not listed"}</span>
              </Row>
            </dl>
            <p className="text-xs text-muted-foreground">Community data from Mobile Legends Wiki via MLBBDex. Artwork © Moonton and respective rights holders.</p>
          </div>
        </>
      )}
    </DialogContent>
  </Dialog>
);

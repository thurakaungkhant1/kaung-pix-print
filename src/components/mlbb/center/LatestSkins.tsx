import { useMemo, useState } from "react";
import { Shirt } from "lucide-react";
import { heroIconUrl, heroLabel, releaseLabel, sortSkins, type DexSkin, type SkinSort } from "@/lib/mlbbCenter";
import { EmptyState, ErrorState, Pill, SectionHeading, SmartImage, SortSelect } from "./parts";

const PAGE = 12;
const SORTS: Array<{ value: SkinSort; label: string }> = [
  { value: "newest", label: "Newest first" }, { value: "oldest", label: "Oldest first" }, { value: "name", label: "Name A–Z" },
];

interface Props {
  skins: DexSkin[];
  loading: boolean;
  error: boolean;
  onRetry: () => void;
  rarity: string;
  sort: SkinSort;
  onRarity: (r: string) => void;
  onSort: (s: SkinSort) => void;
  onOpen: (s: DexSkin) => void;
}

export const HeroAvatar = ({ slug, name, className }: { slug: string; name: string | null; className?: string }) => (
  <SmartImage src={heroIconUrl(slug)} alt={name ? `${name} portrait` : ""} hideOnError className={className ?? "h-9 w-9 shrink-0 rounded-full border border-border"} />
);

const LatestSkins = ({ skins, loading, error, onRetry, rarity, sort, onRarity, onSort, onOpen }: Props) => {
  const [shown, setShown] = useState(PAGE);
  const rarities = useMemo(() => Array.from(new Set(skins.map((s) => s.rarity).filter((r): r is string => !!r))), [skins]);
  const list = useMemo(() => sortSkins(skins.filter((s) => rarity === "all" || s.rarity === rarity), sort), [skins, rarity, sort]);

  return (
    <section aria-labelledby="skins-heading" className="space-y-5">
      <SectionHeading
        id="skins-heading"
        eyebrow="Skins"
        title="Latest Skins"
        description="The most recently released Mobile Legends skins."
        action={<SortSelect label="Sort" value={sort} onChange={(v) => { setShown(PAGE); onSort(v); }} options={SORTS} />}
      />
      {rarities.length > 0 && (
        <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 scrollbar-hide lg:mx-0 lg:flex-wrap lg:px-0" role="group" aria-label="Skin rarity">
          <Pill active={rarity === "all"} onClick={() => { setShown(PAGE); onRarity("all"); }}>All rarities</Pill>
          {rarities.map((r) => <Pill key={r} active={rarity === r} onClick={() => { setShown(PAGE); onRarity(r); }}>{r}</Pill>)}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-[repeat(2,minmax(0,1fr))] gap-3 md:grid-cols-3 lg:grid-cols-4 lg:gap-5" aria-busy="true">
          {Array.from({ length: 8 }).map((_, i) => <div key={i} className="h-44 animate-pulse rounded-2xl bg-card" />)}
        </div>
      ) : error ? (
        <ErrorState text="Couldn't load the latest skins." onRetry={onRetry} />
      ) : list.length === 0 ? (
        <EmptyState icon={Shirt} title={skins.length ? "No skins with this rarity" : "No skins saved yet"} text={skins.length ? "Pick another rarity to see more skins." : "Skins appear here after the next data update."} />
      ) : (
        <>
          <ul className="grid grid-cols-[repeat(2,minmax(0,1fr))] gap-3 md:grid-cols-3 lg:grid-cols-4 lg:gap-5">
            {list.slice(0, shown).map((s) => (
              <li key={s.id}>
                <button onClick={() => onOpen(s)} className="group flex h-full w-full flex-col overflow-hidden rounded-2xl border border-border bg-card text-left transition-all hover:-translate-y-0.5 hover:border-primary/60">
                  <div className="relative">
                    <SmartImage src={s.image_url} alt={`${s.name} artwork`} className="aspect-[4/3] lg:aspect-video" imgClassName="transition-transform duration-500 group-hover:scale-105" />
                    {s.rarity && <span className="absolute left-2 top-2 rounded-full border border-border bg-background/75 px-2 py-0.5 text-[10px] font-bold backdrop-blur">{s.rarity}</span>}
                  </div>
                  <div className="flex flex-1 items-center gap-2.5 p-3">
                    <HeroAvatar slug={s.hero} name={heroLabel(s.hero, s.hero_name)} />
                    <div className="min-w-0">
                      <h3 className="truncate font-display text-sm font-bold">{s.name}</h3>
                      <p className="truncate text-xs text-muted-foreground">{heroLabel(s.hero, s.hero_name)}</p>
                      {releaseLabel(s.release) && <p className="truncate text-[11px] text-muted-foreground/80">{releaseLabel(s.release)}</p>}
                    </div>
                  </div>
                </button>
              </li>
            ))}
          </ul>
          <div className="flex flex-col items-center gap-2">
            <p className="text-xs text-muted-foreground">Showing {Math.min(shown, list.length)} of {list.length} skins</p>
            {shown < list.length && (
              <button onClick={() => setShown((n) => n + PAGE)} className="h-11 rounded-full border border-border bg-card px-6 text-sm font-bold transition-colors hover:border-primary/60">Show more skins</button>
            )}
          </div>
        </>
      )}
    </section>
  );
};

export default LatestSkins;

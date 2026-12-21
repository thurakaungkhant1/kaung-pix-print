import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { CalendarDays, ChevronRight, Smartphone, Send, Diamond } from "lucide-react";
import type { GameCatalogItem } from "@/hooks/useGameCatalog";
import { useFeatureFlag } from "@/hooks/useFeatureFlag";
import { supabase } from "@/integrations/supabase/client";
import { mobileShopUrl } from "@/lib/homeProducts";

/** Compact storefront shortcuts; uses the same VPS identities and mobile catalogue. */
const HomeProducts = ({ items }: { items: GameCatalogItem[] }) => {
  const { enabled: mobileEnabled } = useFeatureFlag("mobile_services", true);
  const { enabled: digitalEnabled } = useFeatureFlag("digital_products", true);
  const { data: operators = [] } = useQuery({
    queryKey: ["home-mobile-operators"],
    queryFn: async () => {
      const { data, error } = await supabase.from("mobile_operators").select("name,logo_url").eq("is_active", true).order("display_order");
      if (error) throw error;
      return data ?? [];
    },
    enabled: mobileEnabled,
    staleTime: 5 * 60_000,
  });
  return (
    <section aria-label="Featured products" className="space-y-3">
      {digitalEnabled && items.length > 0 && (
        <div className="grid grid-cols-2 gap-3">
          {items.map((item) => (
            <Link key={item.category_key} to={`/game?view=shop&g=${encodeURIComponent(item.category_key)}`}
              className="flex items-center gap-2.5 rounded-2xl border border-border bg-card p-3 shadow-sm transition hover:border-primary/40">
              {item.image_url ? <img src={item.image_url} alt="" className="h-11 w-11 shrink-0 rounded-xl object-cover" /> :
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  {item.category_key.toLowerCase().includes("telegram") ? <Send className="h-5 w-5" /> : <Diamond className="h-5 w-5" />}
                </span>}
              <span className="min-w-0"><span className="block text-xs font-bold leading-5">{item.name}</span><span className="text-[10px] text-muted-foreground">Top up <ChevronRight className="inline h-3 w-3" /></span></span>
            </Link>
          ))}
        </div>
      )}
      {mobileEnabled && (
        <div className="grid grid-cols-3 gap-2">
          {["Mytel", "U9", "ATOM"].map((name) => {
            const operator = operators.find((op) => op.name.toLowerCase() === name.toLowerCase() || (name === "U9" && op.name.toLowerCase() === "ooredoo"));
            return <Link key={name} to={mobileShopUrl(operator?.name ?? name)}
              className="flex items-center justify-center gap-2 rounded-xl border border-border bg-card px-2 py-3 text-xs font-bold transition hover:border-primary/40">
              {operator?.logo_url ? <img src={operator.logo_url} alt="" className="h-7 w-7 rounded-lg object-contain" /> : <Smartphone className="h-4 w-4 text-primary" />}
              {name}
            </Link>;
          })}
        </div>
      )}
      <Link to="/mlbb-events" className="flex h-10 items-center justify-between rounded-xl border border-primary/20 bg-primary/5 px-3 text-sm font-semibold text-primary">
        <span className="flex items-center gap-2"><CalendarDays className="h-4 w-4" /> MLBB Events</span><ChevronRight className="h-4 w-4" />
      </Link>
    </section>
  );
};

export default HomeProducts;
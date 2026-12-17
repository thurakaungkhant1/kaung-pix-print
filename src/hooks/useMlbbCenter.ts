import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { DexEvent, DexSkin, DexSyncState } from "@/lib/mlbbCenter";

/** Cached MLBBDex data. The app reads these tables only; the backend job refreshes them daily. */
export function useDexEvents() {
  return useQuery({
    queryKey: ["mlbb-dex", "events"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("mlbb_dex_events")
        .select("id,name,kind,hero,hero_name,skin,starts_at,ends_at,image_url,link")
        .order("starts_at", { ascending: false, nullsFirst: false }).order("id").limit(200);
      if (error) throw error;
      return (data ?? []) as DexEvent[];
    },
    staleTime: 10 * 60_000,
  });
}

export function useDexSkins() {
  return useQuery({
    queryKey: ["mlbb-dex", "skins"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("mlbb_dex_skins")
        .select("id,hero,hero_name,name,release,release_date,rarity,series,image_url")
        .order("release", { ascending: false, nullsFirst: false }).order("id").limit(300);
      if (error) throw error;
      return (data ?? []) as DexSkin[];
    },
    staleTime: 10 * 60_000,
  });
}

export function useDexSyncState() {
  return useQuery({
    queryKey: ["mlbb-dex", "state"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("mlbb_dex_sync_state")
        .select("status,last_attempt_at,last_success_at,events_count,skins_count,source_name,source_url,source_license")
        .maybeSingle();
      if (error) throw error;
      return (data ?? null) as DexSyncState | null;
    },
    staleTime: 5 * 60_000,
  });
}

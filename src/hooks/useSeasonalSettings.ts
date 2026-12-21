import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { DEFAULT_SEASONAL_SETTINGS, SEASONAL_CACHE_KEY, normalizeSeasonalSettings, type SeasonalSettings } from "@/lib/seasonalEffects";

export const SEASONAL_SETTINGS_KEY = ["seasonal-effects-settings"] as const;

const readCache = (): SeasonalSettings | undefined => {
  try {
    const raw = localStorage.getItem(SEASONAL_CACHE_KEY);
    return raw ? normalizeSeasonalSettings(JSON.parse(raw)) : undefined;
  } catch {
    return undefined;
  }
};

export const fetchSeasonalSettings = async (): Promise<SeasonalSettings> => {
  // Everyone reads only the animation setup; the full record is admin-only.
  const { data, error } = await (supabase as any).rpc("seasonal_effects_config");
  if (error) throw error;
  const settings = data ? normalizeSeasonalSettings(data) : DEFAULT_SEASONAL_SETTINGS;
  try { localStorage.setItem(SEASONAL_CACHE_KEY, JSON.stringify(settings)); } catch { /* storage full or blocked */ }
  return settings;
};

export const saveSeasonalSettings = async (settings: SeasonalSettings, userId?: string | null) => {
  const { error } = await (supabase as any)
    .from("seasonal_effects_settings")
    .upsert({ id: true, config: settings, updated_at: new Date().toISOString(), updated_by: userId ?? null }, { onConflict: "id" });
  if (error) throw error;
  try { localStorage.setItem(SEASONAL_CACHE_KEY, JSON.stringify(settings)); } catch { /* ignore */ }
};

/** Saved seasonal settings; the last known copy shows first so nothing waits on the network. */
export const useSeasonalSettings = () =>
  useQuery({
    queryKey: SEASONAL_SETTINGS_KEY,
    queryFn: fetchSeasonalSettings,
    initialData: readCache,
    initialDataUpdatedAt: 0,
    staleTime: 5 * 60_000,
    refetchInterval: 15 * 60_000,
    retry: 3,
  });

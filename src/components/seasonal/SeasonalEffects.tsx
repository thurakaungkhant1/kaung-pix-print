import { useEffect, useState, useSyncExternalStore } from "react";
import { useLocation } from "react-router-dom";
import { useSeasonalSettings } from "@/hooks/useSeasonalSettings";
import { useLanguage } from "@/contexts/LanguageContext";
import { DEFAULT_SEASONAL_SETTINGS, SEASONAL_OPT_OUT_KEY, resolveSeasonalTheme, yangonDateKey, type SeasonalTheme } from "@/lib/seasonalEffects";
import SeasonalLayer from "./SeasonalLayer";

const OPT_OUT_EVENT = "kaung-seasonal-opt-out";

const readOptOut = () => {
  try { return localStorage.getItem(SEASONAL_OPT_OUT_KEY) === "1"; } catch { return false; }
};
const subscribeOptOut = (cb: () => void) => {
  window.addEventListener(OPT_OUT_EVENT, cb);
  window.addEventListener("storage", cb);
  return () => { window.removeEventListener(OPT_OUT_EVENT, cb); window.removeEventListener("storage", cb); };
};

/** The visitor's own "turn animations off" choice, kept on this device. */
export const useSeasonalOptOut = () => {
  const off = useSyncExternalStore(subscribeOptOut, readOptOut, () => false);
  const setOff = (value: boolean) => {
    try {
      if (value) localStorage.setItem(SEASONAL_OPT_OUT_KEY, "1");
      else localStorage.removeItem(SEASONAL_OPT_OUT_KEY);
    } catch { /* storage blocked */ }
    window.dispatchEvent(new Event(OPT_OUT_EVENT));
  };
  return [off, setOff] as const;
};

const motionQuery = () => window.matchMedia?.("(prefers-reduced-motion: reduce)");
const subscribeMotion = (cb: () => void) => {
  const mq = motionQuery();
  mq?.addEventListener?.("change", cb);
  return () => mq?.removeEventListener?.("change", cb);
};
const subscribeHidden = (cb: () => void) => {
  document.addEventListener("visibilitychange", cb);
  return () => document.removeEventListener("visibilitychange", cb);
};

const GREETINGS: Partial<Record<SeasonalTheme, { en: string; my: string }>> = {
  thingyan: { en: "Happy Thingyan!", my: "သင်္ကြန်အခါသမယ ပျော်ရွှင်ပါစေ" },
  new_year: { en: "Happy Myanmar New Year!", my: "မြန်မာနှစ်သစ်မှာ မင်္ဂလာအပေါင်းနဲ့ ပြည့်စုံပါစေ" },
};

/**
 * Global decorative overlay, mounted once beside the routes so it survives
 * page changes. It sits behind page content and never takes pointer events.
 */
const SeasonalEffects = () => {
  const { data } = useSeasonalSettings();
  const { language } = useLanguage();
  const { pathname } = useLocation();
  const [optedOut] = useSeasonalOptOut();
  const reducedMotion = useSyncExternalStore(subscribeMotion, () => !!motionQuery()?.matches, () => false);
  const hidden = useSyncExternalStore(subscribeHidden, () => document.hidden, () => false);

  // Re-check the Myanmar date now and then so the theme changes at midnight without a reload.
  const [day, setDay] = useState(() => yangonDateKey());
  useEffect(() => {
    const id = window.setInterval(() => setDay(yangonDateKey()), 10 * 60_000);
    return () => window.clearInterval(id);
  }, []);

  const settings = data ?? DEFAULT_SEASONAL_SETTINGS;
  const onAuthPage = pathname.startsWith("/auth");
  // `day` is read so the theme is recomputed when the Myanmar date changes.
  const theme = !optedOut && !reducedMotion && !onAuthPage && day ? resolveSeasonalTheme(settings) : null;

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("sfx-on", !!theme);
    return () => root.classList.remove("sfx-on");
  }, [theme]);

  if (!theme) return null;
  const greeting = GREETINGS[theme];
  return (
    <>
      <SeasonalLayer theme={theme} intensity={settings.intensity} paused={hidden} />
      {greeting && (
        <div key={theme} className="sfx-greeting" data-testid="seasonal-greeting" role="status">
          {language === "my" ? greeting.my : greeting.en}
        </div>
      )}
    </>
  );
};

export default SeasonalEffects;

import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Loader2, Save, Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent } from "@/components/ui/card";
import { toast } from "sonner";
import { useAuth } from "@/contexts/AuthContext";
import SeasonalLayer from "@/components/seasonal/SeasonalLayer";
import { SEASONAL_SETTINGS_KEY, fetchSeasonalSettings, saveSeasonalSettings } from "@/hooks/useSeasonalSettings";
import {
  DEFAULT_SEASONAL_SETTINGS, FESTIVALS, INTENSITIES, SEASONAL_THEMES, THEME_LABELS,
  resolveSeasonalTheme, seasonalSettingsErrors,
  type FestivalId, type Intensity, type SeasonalSettings, type SeasonalTheme,
} from "@/lib/seasonalEffects";

const selectClass = "h-10 w-full rounded-md border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring";
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const MONTH_DAYS = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const pad = (n: number) => String(n).padStart(2, "0");

const MonthDay = ({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) => {
  const month = Number(value.slice(0, 2));
  const day = Number(value.slice(3));
  return (
    <div className="space-y-1.5">
      <Label className="text-xs">{label}</Label>
      <div className="flex gap-2">
        <select
          aria-label={`${label} month`}
          className={selectClass}
          value={month}
          onChange={(e) => {
            const m = Number(e.target.value);
            onChange(`${pad(m)}-${pad(Math.min(day, MONTH_DAYS[m - 1]))}`);
          }}
        >
          {MONTHS.map((name, i) => <option key={name} value={i + 1}>{name}</option>)}
        </select>
        <select aria-label={`${label} day`} className={`${selectClass} w-20`} value={day} onChange={(e) => onChange(`${pad(month)}-${pad(Number(e.target.value))}`)}>
          {Array.from({ length: MONTH_DAYS[month - 1] }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}
        </select>
      </div>
    </div>
  );
};

const SeasonalEffectsManage = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const [form, setForm] = useState<SeasonalSettings>(DEFAULT_SEASONAL_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [saving, setSaving] = useState(false);
  const [previewTheme, setPreviewTheme] = useState<SeasonalTheme | "live">("live");

  useEffect(() => {
    let alive = true;
    fetchSeasonalSettings()
      .then((s) => { if (alive) setForm(s); })
      .catch(() => { if (alive) setLoadError(true); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, []);

  const patch = (p: Partial<SeasonalSettings>) => setForm((f) => ({ ...f, ...p }));
  const setFestival = (id: FestivalId, key: "start" | "end", value: string) =>
    setForm((f) => ({ ...f, festivals: { ...f.festivals, [id]: { ...f.festivals[id], [key]: value } } }));
  const setSeason = (id: "rain" | "snow", key: "start" | "end", value: string) =>
    setForm((f) => ({ ...f, seasons: { ...f.seasons, [id]: { ...f.seasons[id], [key]: value } } }));

  const liveTheme = resolveSeasonalTheme(form);
  const shownTheme = previewTheme === "live" ? liveTheme : previewTheme;

  const save = async () => {
    const errors = seasonalSettingsErrors(form);
    if (errors.length) return toast.error(errors[0]);
    setSaving(true);
    try {
      await saveSeasonalSettings(form, user?.id);
      queryClient.setQueryData(SEASONAL_SETTINGS_KEY, form);
      toast.success("Seasonal effects saved");
    } catch (e: any) {
      toast.error(e?.message || "Could not save");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-background pb-24">
      <header className="sticky top-0 z-40 bg-background/95 backdrop-blur border-b">
        <div className="container max-w-screen-md mx-auto px-4 py-3 flex items-center gap-3">
          <Button variant="ghost" size="icon" aria-label="Back" onClick={() => navigate("/admin")}><ArrowLeft className="h-5 w-5" /></Button>
          <div>
            <h1 className="text-xl font-bold flex items-center gap-2"><Sparkles className="h-5 w-5" /> Seasonal Effects</h1>
            <p className="text-xs text-muted-foreground">ရာသီနဲ့ ပွဲတော်အလိုက် နောက်ခံ animation</p>
          </div>
        </div>
      </header>

      <main className="container max-w-screen-md mx-auto px-4 py-6 space-y-4">
        {loading ? (
          <div className="flex justify-center py-10"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>
        ) : (
          <>
            {loadError && <p className="text-sm text-destructive">သိမ်းထားတဲ့ setting ကို ဖတ်မရပါ။ မူလတန်ဖိုးတွေ ပြထားပါတယ်။</p>}

            <Card>
              <CardContent className="p-4 space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <Label htmlFor="sfx-enabled" className="text-sm font-semibold">Seasonal effects</Label>
                    <p className="text-xs text-muted-foreground">ပိတ်ထားရင် customer အားလုံးအတွက် animation မပြပါ</p>
                  </div>
                  <Switch id="sfx-enabled" checked={form.enabled} onCheckedChange={(v) => patch({ enabled: v })} />
                </div>
                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="sfx-mode" className="text-xs">Mode</Label>
                    <select id="sfx-mode" className={selectClass} value={form.mode} onChange={(e) => patch({ mode: e.target.value as SeasonalSettings["mode"] })}>
                      <option value="auto">Automatic (by date)</option>
                      <option value="manual">Manual</option>
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="sfx-theme" className="text-xs">Manual theme</Label>
                    <select id="sfx-theme" className={selectClass} value={form.manualTheme} disabled={form.mode !== "manual"} onChange={(e) => patch({ manualTheme: e.target.value as SeasonalTheme })}>
                      {SEASONAL_THEMES.map((t) => <option key={t} value={t}>{THEME_LABELS[t]}</option>)}
                    </select>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="sfx-intensity" className="text-xs">Intensity</Label>
                    <select id="sfx-intensity" className={selectClass} value={form.intensity} onChange={(e) => patch({ intensity: e.target.value as Intensity })}>
                      {INTENSITIES.map((i) => <option key={i} value={i}>{i[0].toUpperCase() + i.slice(1)}</option>)}
                    </select>
                  </div>
                </div>
                <p className="text-sm" data-testid="sfx-live-theme">
                  Save လုပ်ရင် customer တွေ အခုမြင်ရမယ့်ပုံစံ: <span className="font-semibold">{liveTheme ? THEME_LABELS[liveTheme] : "Off"}</span>
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4 space-y-3">
                <div>
                  <h2 className="text-sm font-semibold">Preview</h2>
                  <p className="text-xs text-muted-foreground">Save မလုပ်ခင် ဒီမှာ ကြိုကြည့်နိုင်ပါတယ်။ Customer တွေဆီ မရောက်သေးပါ။</p>
                </div>
                <div className="space-y-1.5 max-w-xs">
                  <Label htmlFor="sfx-preview" className="text-xs">Preview theme</Label>
                  <select id="sfx-preview" className={selectClass} value={previewTheme} onChange={(e) => setPreviewTheme(e.target.value as SeasonalTheme | "live")}>
                    <option value="live">Current settings</option>
                    {SEASONAL_THEMES.map((t) => <option key={t} value={t}>{THEME_LABELS[t]}</option>)}
                  </select>
                </div>
                <div className="relative h-72 overflow-hidden rounded-xl border bg-background">
                  {shownTheme ? (
                    <SeasonalLayer key={`${shownTheme}-${form.intensity}`} theme={shownTheme} intensity={form.intensity} contained />
                  ) : (
                    <p className="absolute inset-0 flex items-center justify-center text-sm text-muted-foreground">Effects are off</p>
                  )}
                  <div className="absolute inset-x-4 bottom-4 rounded-xl border bg-card p-3 shadow-sm">
                    <p className="text-sm font-semibold">{shownTheme ? THEME_LABELS[shownTheme] : "Off"} · {form.intensity}</p>
                    <p className="text-xs text-muted-foreground">Animation က စာနဲ့ ခလုတ်တွေရဲ့ နောက်မှာပဲ ပေါ်ပါတယ်။</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4 space-y-3">
                <div>
                  <h2 className="text-sm font-semibold">Seasons</h2>
                  <p className="text-xs text-muted-foreground">Automatic mode မှာ နှစ်တိုင်း ဒီရက်တွေအတိုင်း ပြပါတယ်။ ကျန်တဲ့ရက်တွေက Normal ပါ။</p>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <MonthDay label="Rain starts" value={form.seasons.rain.start} onChange={(v) => setSeason("rain", "start", v)} />
                  <MonthDay label="Rain ends" value={form.seasons.rain.end} onChange={(v) => setSeason("rain", "end", v)} />
                  <MonthDay label="Snow starts" value={form.seasons.snow.start} onChange={(v) => setSeason("snow", "start", v)} />
                  <MonthDay label="Snow ends" value={form.seasons.snow.end} onChange={(v) => setSeason("snow", "end", v)} />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4 space-y-3">
                <div>
                  <h2 className="text-sm font-semibold">Festival dates</h2>
                  <p className="text-xs text-muted-foreground">ပွဲတော်ရက်တွေက နှစ်တိုင်း မတူလို့ နှစ်စဉ် ရက်အသစ်ထည့်ပေးပါ။ ရက်မထည့်ထားရင် အဲဒီပွဲတော်ပုံစံ မပြပါ။ ပွဲတော်ရက်အတွင်းဆို ရာသီပုံစံထက် ဦးစားပေးပြပါတယ် (Myanmar time)။</p>
                </div>
                {FESTIVALS.map((id) => (
                  <div key={id} className="grid gap-2 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
                    <div className="space-y-1.5">
                      <Label htmlFor={`sfx-${id}-start`} className="text-xs">{THEME_LABELS[id]} start</Label>
                      <Input id={`sfx-${id}-start`} type="date" value={form.festivals[id].start} onChange={(e) => setFestival(id, "start", e.target.value)} />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor={`sfx-${id}-end`} className="text-xs">{THEME_LABELS[id]} end</Label>
                      <Input id={`sfx-${id}-end`} type="date" value={form.festivals[id].end} min={form.festivals[id].start || undefined} onChange={(e) => setFestival(id, "end", e.target.value)} />
                    </div>
                    <Button
                      type="button" variant="ghost" size="icon" aria-label={`Clear ${THEME_LABELS[id]} dates`}
                      disabled={!form.festivals[id].start && !form.festivals[id].end}
                      onClick={() => setForm((f) => ({ ...f, festivals: { ...f.festivals, [id]: { start: "", end: "" } } }))}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                ))}
              </CardContent>
            </Card>

            <Button className="w-full" onClick={save} disabled={saving}>
              {saving ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
              Save and apply
            </Button>
          </>
        )}
      </main>
    </div>
  );
};

export default SeasonalEffectsManage;

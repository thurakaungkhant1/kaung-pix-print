import { useEffect, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, CheckCircle2, Cloud, Loader2, Package, Pencil, RefreshCw, Search, Trash2, XCircle } from "lucide-react";
import MobileLayout from "@/components/MobileLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { useFeatureFlag } from "@/hooks/useFeatureFlag";
import { KGAMESHOP_FLAG, KGAMESHOP_GAMES_URL, KGAMESHOP_MERGE_FLAG } from "@/hooks/useGameCatalog";
import { automaticKgPackage, KGAMESHOP_PRODUCTS_URL, type KGameShopProduct } from "@/lib/kgameshop";
import { supabase } from "@/integrations/supabase/client";

type ApiGame = { game: string; name: string; category?: string; icon?: string };
type SavedProduct = { id: number; name: string; price: number; cost_price?: number | null; points_value?: number | null; kgameshop_product_id: string | null; kgameshop_game: string | null; kgameshop_region: string | null };

const KGameShopManage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { toast } = useToast();
  const { enabled: kgameshopOn, setFlag: setKgameshopFlag, loading } = useFeatureFlag(KGAMESHOP_FLAG, false);
  const { enabled: mergeOn, setFlag: setMergeFlag } = useFeatureFlag(KGAMESHOP_MERGE_FLAG, true);
  const [games, setGames] = useState<ApiGame[]>([]);
  const [gameSearch, setGameSearch] = useState("");
  const [selectedGame, setSelectedGame] = useState<ApiGame | null>(null);
  const [apiProducts, setApiProducts] = useState<KGameShopProduct[]>([]);
  const [savedProducts, setSavedProducts] = useState<SavedProduct[]>([]);
  const [gamesLoading, setGamesLoading] = useState(true);
  const [productsLoading, setProductsLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);
  const [rate, setRate] = useState("4500");
  const [selectedApiProduct, setSelectedApiProduct] = useState<KGameShopProduct | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [packageName, setPackageName] = useState("");
  const [packagePrice, setPackagePrice] = useState("");
  const [packageCoins, setPackageCoins] = useState("0");
  const [kgBalance, setKgBalance] = useState<{ balance: number | null; currency: string | null; checked_at: string } | null>(null);
  const [balanceLoading, setBalanceLoading] = useState(false);
  const [balanceError, setBalanceError] = useState<string | null>(null);

  const loadBalance = async () => {
    setBalanceLoading(true); setBalanceError(null);
    const { data, error } = await supabase.functions.invoke("kgameshop-order", { body: { action: "balance" } });
    let msg = data?.error as string | undefined;
    if (error) { try { msg = (await (error as any).context?.json())?.error || error.message; } catch { msg = error.message; } }
    if (msg) setBalanceError(msg); else setKgBalance(data);
    setBalanceLoading(false);
  };

  useEffect(() => { void loadGames(); void loadRate(); void loadBalance(); }, []);
  useEffect(() => { if (selectedGame) void loadProducts(selectedGame.game); }, [selectedGame]);

  const loadRate = async () => {
    const { data } = await supabase.from("ad_settings").select("setting_value").eq("setting_key", "usd_to_mmk_rate").maybeSingle();
    if (data?.setting_value) setRate(data.setting_value);
  };

  const loadGames = async () => {
    setGamesLoading(true);
    try {
      const response = await fetch(KGAMESHOP_GAMES_URL, { headers: { Accept: "application/json" } });
      const body = await response.json();
      if (!response.ok || body?.ok === false) throw new Error(body?.message || body?.error || `Request failed (${response.status})`);
      const list = Array.isArray(body) ? body : Array.isArray(body?.games) ? body.games : Array.isArray(body?.data) ? body.data : [];
      setGames(list.map((game: any) => ({ game: String(game.game), name: String(game.name), category: game.category, icon: game.icon })));
      const requested = list.find((game: ApiGame) => game.game === searchParams.get("g"));
      if (requested) setSelectedGame(requested);
      setResult({ ok: true, message: `Connected. ${list.length} games received.` });
    } catch (error: any) {
      setResult({ ok: false, message: error?.message || "Could not reach VPS game API" });
    } finally { setGamesLoading(false); }
  };

  const loadProducts = async (game: string) => {
    setProductsLoading(true);
    setApiProducts([]);
    setSelectedApiProduct(null);
    setEditingId(null);
    try {
      const response = await fetch(`${KGAMESHOP_PRODUCTS_URL}?game=${encodeURIComponent(game)}`, { headers: { Accept: "application/json" } });
      const body = await response.json();
      if (!response.ok || body?.ok === false) throw new Error(body?.message || body?.error || `Request failed (${response.status})`);
      const list = Array.isArray(body) ? body : Array.isArray(body?.products) ? body.products : Array.isArray(body?.data) ? body.data : [];
      setApiProducts(list.map((item: any) => ({ product_id: String(item.product_id), name: String(item.name), price_usd: Number(item.price_usd || 0), is_bundle: !!item.is_bundle, bundle_summary: item.bundle_summary })));
      setProductsLoading(false);
      const saved = await (supabase as any).from("products").select("id,name,price,cost_price,points_value,kgameshop_product_id,kgameshop_game,kgameshop_region").eq("kgameshop_enabled", true).eq("kgameshop_game", game).order("price");
      if (saved.error) throw saved.error;
      setSavedProducts((saved.data || []) as SavedProduct[]);
    } catch (error: any) {
      toast({ title: "Packages unavailable", description: error?.message || "Could not load packages", variant: "destructive" });
    } finally { setProductsLoading(false); }
  };

  const chooseProduct = (product: KGameShopProduct) => {
    setSelectedApiProduct(product);
    setEditingId(null);
    setPackageName(product.name);
    setPackagePrice(String(Math.round(product.price_usd * Number(rate || 0))));
    setPackageCoins(String(savedProducts.find((p) => p.kgameshop_product_id === product.product_id)?.points_value ?? 0));
  };

  const editSaved = (product: SavedProduct) => {
    setEditingId(product.id);
    setSelectedApiProduct(apiProducts.find((item) => item.product_id === product.kgameshop_product_id) || null);
    setPackageName(product.name);
    setPackagePrice(String(product.price));
    setPackageCoins(String(product.points_value ?? 0));
  };

  const saveRate = async () => {
    const value = Number(rate);
    if (!Number.isFinite(value) || value <= 0) return toast({ title: "Invalid rate", variant: "destructive" });
    setSaving(true);
    const { error } = await supabase.from("ad_settings").update({ setting_value: String(value), updated_at: new Date().toISOString() }).eq("setting_key", "usd_to_mmk_rate");
    setSaving(false);
    toast({ title: error ? "Save failed" : "MMK rate saved", description: error?.message, variant: error ? "destructive" : undefined });
    if (!error && selectedApiProduct && !editingId) setPackagePrice(String(Math.round(selectedApiProduct.price_usd * value)));
  };

  const savePackage = async () => {
    if (!selectedGame || !selectedApiProduct || !packageName.trim() || Number(packagePrice) <= 0) {
      toast({ title: "Package and valid MMK price required", variant: "destructive" }); return;
    }
    setSaving(true);
    const payload = {
      name: packageName.trim(), price: Number(packagePrice), cost_price: Math.round(selectedApiProduct.price_usd * Number(rate)),
      image_url: selectedGame.icon || "/placeholder.svg", description: selectedApiProduct.bundle_summary || null,
      category: selectedGame.game, points_value: Math.max(0, Math.round(Number(packageCoins) || 0)), status: "available", kgameshop_enabled: true,
      kgameshop_game: selectedGame.game, kgameshop_product_id: selectedApiProduct.product_id, kgameshop_region: null,
    };
    const existingId = editingId || savedProducts.find((product) => product.kgameshop_product_id === selectedApiProduct.product_id)?.id || null;
    const query = existingId
      ? (supabase as any).from("products").update(payload).eq("id", existingId)
      : (supabase as any).from("products").insert(payload);
    const { error } = await query;
    setSaving(false);
    if (error) return toast({ title: "Save failed", description: error.message, variant: "destructive" });
    toast({ title: existingId ? "Package updated" : "Package added to shop" });
    setSelectedApiProduct(null); setEditingId(null); setPackageName(""); setPackagePrice(""); setPackageCoins("0");
    void loadProducts(selectedGame.game);
  };

  const deletePackage = async (id: number) => {
    const saved = savedProducts.find((p) => p.id === id);
    const api = apiProducts.find((p) => p.product_id === saved?.kgameshop_product_id);
    if (!api || !selectedGame) return toast({ title: "Reset unavailable", description: "Refresh VPS packages and try again.", variant: "destructive" });
    if (!confirm("Remove the manual price and use the current MMK rate? The package and previous orders will be kept.")) return;
    setSaving(true);
    try {
      const { data: rateRow, error: rateError } = await supabase.from("ad_settings").select("setting_value").eq("setting_key", "usd_to_mmk_rate").single();
      if (rateError) throw rateError;
      const payload = automaticKgPackage(api, Number(rateRow.setting_value));
      const { error } = await supabase.from("products").update(payload).eq("id", id).eq("kgameshop_game", selectedGame.game).select("id").single();
      if (error) throw error;
      toast({ title: "Manual price removed", description: "This package now uses the MMK rate. Previous orders are unchanged." });
      await loadProducts(selectedGame.game);
    } catch (error: any) {
      toast({ title: "Reset failed", description: error.message, variant: "destructive" });
    } finally { setSaving(false); }
  };

  const apply = async (setter: typeof setKgameshopFlag, value: boolean, label: string) => {
    const error = await setter(value, label);
    toast({ title: error ? "Update failed" : "Saved", description: error?.message || "Game Shop updated.", variant: error ? "destructive" : undefined });
  };

  const manualProducts = savedProducts.filter((p) => p.kgameshop_region !== "auto");
  const filteredGames = useMemo(() => games.filter((game) => game.name.toLowerCase().includes(gameSearch.toLowerCase())), [games, gameSearch]);

  return (
    <MobileLayout className="pb-24">
      <header className="sticky top-0 z-40 bg-gradient-primary p-4 text-primary-foreground">
        <div className="flex items-center gap-3"><Button variant="ghost" size="icon" onClick={() => navigate("/admin")}><ArrowLeft /></Button><Cloud /><div className="flex-1"><h1 className="text-lg font-bold">KGameShop API</h1><p className="text-xs opacity-80">VPS games, packages and MMK prices</p></div><Button variant="secondary" size="sm" onClick={() => navigate("/admin/resellers")}>Resellers</Button></div>
      </header>
      <div className="mx-auto max-w-screen-xl space-y-4 p-4">
        <div className="grid gap-4 lg:grid-cols-2">
          <Card><CardContent className="flex items-center gap-3 p-4"><div className="flex-1"><p className="text-sm font-semibold">Use VPS Game List</p><p className="text-xs text-muted-foreground">Show games loaded from your VPS.</p></div><Switch checked={kgameshopOn} disabled={loading} onCheckedChange={(v) => apply(setKgameshopFlag, v, "Use KGameShop Game List")} /></CardContent></Card>
          <Card><CardContent className="flex items-center gap-3 p-4"><div className="flex-1"><p className="text-sm font-semibold">Keep manual games visible</p><p className="text-xs text-muted-foreground">Show your own games together with VPS games.</p></div><Switch checked={mergeOn} disabled={!kgameshopOn} onCheckedChange={(v) => apply(setMergeFlag as any, v, "Keep manual games with KGameShop")} /></CardContent></Card>
        </div>

        <Card><CardHeader><div className="flex items-center justify-between"><CardTitle className="text-base">KGameShop Balance</CardTitle><Button variant="outline" size="sm" onClick={loadBalance} disabled={balanceLoading}><RefreshCw className={balanceLoading ? "mr-1 h-4 w-4 animate-spin" : "mr-1 h-4 w-4"} />Check again</Button></div></CardHeader><CardContent className="space-y-1">{balanceError ? <p className="flex items-center gap-2 text-sm text-destructive"><XCircle className="h-4 w-4" />{balanceError}</p> : kgBalance ? <><p className="text-2xl font-bold text-primary">{kgBalance.balance === null ? "-" : kgBalance.balance.toLocaleString(undefined, { maximumFractionDigits: 4 })} <span className="text-base font-semibold">{kgBalance.currency || ""}</span></p><p className="text-xs text-muted-foreground">Last checked: {new Date(kgBalance.checked_at).toLocaleString()}</p></> : <Loader2 className="h-5 w-5 animate-spin" />}</CardContent></Card>

        <Card><CardHeader><CardTitle className="text-base">MMK Rate</CardTitle></CardHeader><CardContent className="space-y-3"><Label htmlFor="kg-rate">1 USD equals</Label><div className="flex gap-2"><Input id="kg-rate" type="number" min="1" value={rate} onChange={(e) => { setRate(e.target.value); if (selectedApiProduct && !editingId) setPackagePrice(String(Math.round(selectedApiProduct.price_usd * Number(e.target.value || 0)))); }} /><span className="self-center text-sm font-semibold">MMK</span><Button onClick={saveRate} disabled={saving}>Save Rate</Button></div><p className="text-xs text-muted-foreground">Package USD prices below are converted automatically with this rate. Saved manual prices stay fixed until you remove them.</p></CardContent></Card>

        <Card><CardHeader><div className="flex items-center justify-between"><CardTitle className="text-base">Choose VPS Game</CardTitle><Button variant="outline" size="sm" onClick={loadGames} disabled={gamesLoading}><RefreshCw className={gamesLoading ? "h-4 w-4 animate-spin" : "h-4 w-4"} /></Button></div></CardHeader><CardContent className="space-y-3"><div className="relative"><Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" /><Input className="pl-9" placeholder="Search 200+ games" value={gameSearch} onChange={(e) => setGameSearch(e.target.value)} /></div>{result && <div className={`flex items-center gap-2 text-xs ${result.ok ? "text-primary" : "text-destructive"}`}>{result.ok ? <CheckCircle2 className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}{result.message}</div>}<div className="grid max-h-80 grid-cols-2 gap-2 overflow-y-auto sm:grid-cols-3 lg:grid-cols-4">{filteredGames.map((game) => <Button key={game.game} variant={selectedGame?.game === game.game ? "default" : "outline"} className="h-auto justify-start gap-2 p-2 text-left" onClick={() => setSelectedGame(game)}>{game.icon ? <img src={game.icon} alt="" className="h-9 w-9 rounded object-cover" /> : <Package className="h-5 w-5" />}<span className="line-clamp-2 whitespace-normal text-xs">{game.name}</span></Button>)}</div></CardContent></Card>

        {selectedGame && <div className="grid items-start gap-4 lg:grid-cols-2">
          <Card><CardHeader><CardTitle className="text-base">{selectedGame.name} VPS Packages</CardTitle></CardHeader><CardContent>{productsLoading ? <Loader2 className="mx-auto h-6 w-6 animate-spin" /> : apiProducts.length === 0 ? <p className="py-6 text-center text-sm text-muted-foreground">Products are unavailable for this game.</p> : <div className="space-y-2">{apiProducts.map((product) => <Button key={product.product_id} variant={selectedApiProduct?.product_id === product.product_id ? "secondary" : "outline"} className="h-auto w-full justify-between gap-3 p-3 text-left" onClick={() => chooseProduct(product)}><span className="whitespace-normal text-sm font-medium">{product.name}</span><span className="shrink-0 text-right text-xs"><strong>${product.price_usd.toFixed(2)}</strong><br />{Math.round(product.price_usd * Number(rate || 0)).toLocaleString()} MMK</span></Button>)}</div>}</CardContent></Card>
          <div className="space-y-4">
            <Card><CardHeader><CardTitle className="text-base">{editingId ? "Edit Store Package" : "Add Store Package"}</CardTitle></CardHeader><CardContent className="space-y-3"><div><Label>VPS package</Label><p className="mt-1 text-sm text-muted-foreground">{selectedApiProduct?.name || "Choose a VPS package from the list"}</p></div><div><Label htmlFor="package-name">Package name</Label><Input id="package-name" value={packageName} onChange={(e) => setPackageName(e.target.value)} /></div><div><Label htmlFor="package-price">Selling price (MMK)</Label><Input id="package-price" type="number" min="1" value={packagePrice} onChange={(e) => setPackagePrice(e.target.value)} /></div><div><Label htmlFor="package-coins">Coins given to buyer</Label><Input id="package-coins" type="number" min="0" value={packageCoins} onChange={(e) => setPackageCoins(e.target.value)} /></div>{selectedApiProduct && (() => { const cost = Math.round(selectedApiProduct.price_usd * Number(rate || 0)); const profit = Number(packagePrice || 0) - cost; return <div className="grid grid-cols-3 gap-2 rounded-lg bg-muted/50 p-2 text-center text-xs"><div><p className="text-muted-foreground">Cost</p><p className="font-semibold">{cost.toLocaleString()}</p></div><div><p className="text-muted-foreground">Price</p><p className="font-semibold">{Number(packagePrice || 0).toLocaleString()}</p></div><div><p className="text-muted-foreground">Profit</p><p className={profit >= 0 ? "font-semibold text-green-600" : "font-semibold text-destructive"}>{profit.toLocaleString()}</p></div></div>; })()}<Button className="w-full" onClick={savePackage} disabled={saving || !selectedApiProduct}>{saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}{editingId ? "Update package" : "Add package to shop"}</Button></CardContent></Card>
            <Card><CardHeader><CardTitle className="text-base">Manual Store Prices <Badge variant="secondary">{manualProducts.length}</Badge></CardTitle></CardHeader><CardContent className="space-y-2">{manualProducts.length === 0 ? <p className="py-4 text-center text-sm text-muted-foreground">No manual prices. All VPS packages use the MMK rate.</p> : manualProducts.map((product) => <div key={product.id} className="flex items-center gap-2 rounded-lg border p-3"><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{product.name}</p><p className="text-xs text-primary">{Number(product.price).toLocaleString()} MMK · {product.points_value ?? 0} coins</p><p className="text-[11px] text-muted-foreground">Cost {Number(product.cost_price || 0).toLocaleString()} · Profit {(Number(product.price) - Number(product.cost_price || 0)).toLocaleString()} MMK</p></div><Button size="icon" variant="ghost" aria-label={`Edit ${product.name}`} disabled={saving} onClick={() => editSaved(product)}><Pencil className="h-4 w-4" /></Button><Button size="icon" variant="ghost" aria-label={`Remove manual price for ${product.name}`} title="Remove manual price and use MMK rate" disabled={saving} onClick={() => deletePackage(product.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button></div>)}</CardContent></Card>
          </div>
        </div>}
      </div>
    </MobileLayout>
  );
};

export default KGameShopManage;
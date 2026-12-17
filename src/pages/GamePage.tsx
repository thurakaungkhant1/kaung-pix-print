import { useEffect, useState, useMemo, useRef } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { 
  Diamond, 
  Gamepad2, 
  History, 
  Sparkles, 
  Smartphone, 
  Wifi, 
  Phone, 
  ShoppingBag,
  Zap,
  Gift,
  CreditCard,
  Wallet,
  Plus,
  Percent,
  Loader2,
  Copy,
  CheckCircle2,
  AlertCircle,
  Search,
  ChevronDown,
  ChevronUp
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { clearPendingCheckout, loginUrl, readPendingCheckout, savePendingCheckout } from "@/lib/pendingCheckout";
import MobileLayout from "@/components/MobileLayout";
import AnimatedPage from "@/components/animations/AnimatedPage";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { useFeatureFlag } from "@/hooks/useFeatureFlag";
import WalletDisplay from "@/components/WalletDisplay";
import TopUpDialog from "@/components/TopUpDialog";
import { useGameCatalog } from "@/hooks/useGameCatalog";
import { isDigitalVpsProduct } from "@/lib/gameOrder";
import { KGameShopProducts } from "@/components/KGameShopProducts";
import MlbbEventsEntry from "@/components/mlbb/MlbbEventsEntry";
import { MLBB_GAME_IDS } from "@/lib/mlbbEvents";
import { isMobileLegendsGame } from "@/lib/gameOrder";


import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import EventCountdown from "@/components/EventCountdown";
import { fetchKgSchema, kgFieldPayload, kgMissingField, resolveKgFields, type KgField, type KgSchema } from "@/lib/kgameshop";

interface Product {
  id: number;
  name: string;
  price: number;
  original_price?: number | null;
  image_url: string;
  description: string | null;
  category: string;
  points_value: number;
  kgameshop_enabled?: boolean;
  kgameshop_product_id?: string | null;
  diamond_tier?: string | null;
  event_ends_at?: string | null;
  event_label?: string | null;
}



interface Order {
  id: string;
  created_at: string;
  status: string;
  product_id: number;
  quantity: number;
  price: number;
  game_id: string | null;
  server_id: string | null;
  game_name: string | null;
  phone_number: string;
  products: {
    name: string;
    image_url: string;
    category: string;
  };
}

// Game categories are managed by admins in the Game Shop admin page.
const FALLBACK_GAME_IMAGE = "/images/games/mobile-legends.png";

const MOBILE_CATEGORIES = [
  { id: "Phone Top-up", name: "Phone Top-up", icon: Smartphone },
  { id: "Data Plans", name: "Data Plans", icon: Wifi },
  { id: "Voice Plans", name: "Voice Plans", icon: Phone },
];

const DEFAULT_OPERATORS = ["MPT", "Ooredoo", "Mytel", "Atom"];

const matchesOperator = (productName: string, operator: string) => {
  const n = productName.toLowerCase().trim();
  const o = operator.toLowerCase();
  return n.startsWith(o + " ") || n.startsWith(o + "-") || n === o;
};

interface PendingGameCheckout {
  category: string | null;
  product: any;
  gameId: string;
  serverId: string;
  cocIdType: "tag" | "supercell";
  phoneNumber: string;
  kgValues: Record<string, string>;
}

const GamePage = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  // Selection a guest made before being sent to sign in; restored once here, never auto-ordered.
  const pendingRef = useRef<PendingGameCheckout | null>(null);
  const pendingInit = useRef(false);
  if (!pendingInit.current) {
    pendingInit.current = true;
    const saved = readPendingCheckout<PendingGameCheckout>("/game");
    pendingRef.current = saved && (saved.category || null) === (searchParams.get("g") || null) ? saved : null;
  }
  const pending = pendingRef.current;
  const [digitalCats, setDigitalCats] = useState<{ id: string; name: string; icon: string | null }[]>([]);
  const { enabled: mobileServicesEnabled } = useFeatureFlag("mobile_services", true);
  const { enabled: digitalProductsEnabled } = useFeatureFlag("digital_products", true);
  const { allItems: catalogGames, digitalProducts: digitalVpsProducts, loading: catalogLoading, error: catalogError, reload: reloadCatalog } = useGameCatalog();
  const [operators, setOperators] = useState<{ name: string; logo_url: string | null }[]>(
    DEFAULT_OPERATORS.map((name) => ({ name, logo_url: null }))
  );
  const GAME_CATEGORIES = useMemo(
    () =>
      catalogGames.map((g) => ({
        id: g.category_key,
        name: g.name,
        icon: Diamond,
        color: "text-primary",
        image: g.image_url || FALLBACK_GAME_IMAGE,
        requiresServerId: g.requires_server_id,
        nicknameKey: g.nickname_key,
        cardStyle: g.card_style || "default",
        cardAccent: g.card_accent || "#F5B301",
        showDiscountBadge: g.show_discount_badge !== false,
        priceSuffix: g.price_suffix || "MMK",
        source: g.source || "manual",
        apiSlug: g.category_key,
      })),
    [catalogGames]
  );

  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [showPurchaseDialog, setShowPurchaseDialog] = useState(false);
  const [showTopUpDialog, setShowTopUpDialog] = useState(false);
  const [showSuccessDialog, setShowSuccessDialog] = useState(false);
  const [descExpanded, setDescExpanded] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [gameId, setGameId] = useState(pending?.gameId ?? "");
  const [serverId, setServerId] = useState(pending?.serverId ?? "");
  const [cocIdType, setCocIdType] = useState<"tag" | "supercell">(pending?.cocIdType ?? "tag");

  const [phoneNumber, setPhoneNumber] = useState(pending?.phoneNumber ?? "");
  const [purchasing, setPurchasing] = useState(false);
  const [activeCategory, setActiveCategory] = useState<string>(() => localStorage.getItem("shopActiveTab") || "games");
  const [selectedGameCategory, setSelectedGameCategory] = useState<string | null>(() => localStorage.getItem("shopGameCat"));
  const [selectedMobileService, setSelectedMobileService] = useState<string | null>(() => localStorage.getItem("shopMobileCat"));
  const [selectedOperator, setSelectedOperator] = useState<string | null>(() => localStorage.getItem("shopMobileOperator"));
  const [selectedDiamondTier, setSelectedDiamondTier] = useState<string | null>(null);
  const [nameCheckLoading, setNameCheckLoading] = useState(false);
  const [nameCheckResult, setNameCheckResult] = useState<{ ok: boolean; name?: string; message?: string } | null>(null);
  const [nameCheckError, setNameCheckError] = useState<{ id?: string; server?: string }>({});
  const [gameSearch, setGameSearch] = useState("");

  const nicknameGameKey = (cat: string | null): string | null =>
    GAME_CATEGORIES.find((g) => g.id === cat)?.nicknameKey || null;

  const selectedIsKg = GAME_CATEGORIES.find((g) => g.id === selectedGameCategory)?.source === "kgameshop";

  // KGameShop account-field schema (server is the source of truth).
  const [kgSchema, setKgSchema] = useState<KgSchema | null>(null);
  useEffect(() => {
    setKgSchema(null);
    if (!selectedIsKg || !selectedGameCategory) return;
    let live = true;
    fetchKgSchema(selectedGameCategory).then((s) => { if (live) setKgSchema(s); }).catch(() => {});
    return () => { live = false; };
  }, [selectedIsKg, selectedGameCategory]);
  // Field metadata from the VPS /products response (preserved by KGameShopProducts) is the primary schema.
  const [kgApi, setKgApi] = useState<{ game: string; fields: KgField[] | null } | null>(null);
  const selectedKgSlug = (GAME_CATEGORIES.find((g) => g.id === selectedGameCategory) as any)?.apiSlug || selectedGameCategory;
  const isTelegramProduct = (selectedKgSlug || "").toLowerCase().includes("telegram");
  const kgFields = selectedIsKg
    ? resolveKgFields(kgApi?.game === selectedKgSlug ? kgApi.fields : undefined, kgSchema?.fields)?.map((field, index) =>
        isTelegramProduct && index === 0 ? { ...field, label: "Telegram username", placeholder: "@username" } : field) ?? null
    : null;
  // Entered values keyed by API field key; shared by the Player Credentials section and the Quick Buy dialog.
  const [kgValues, setKgValues] = useState<Record<string, string>>(pending?.kgValues ?? {});
  const kgFieldBody = () => kgFieldPayload(kgFields ?? [], kgValues);
  const kgFieldsKey = JSON.stringify(kgFields);

  // KGameShop games: verify the player via our server once the IDs are complete (debounced).
  useEffect(() => {
    if (!selectedIsKg || !selectedGameCategory || !kgFields) return;
    setNameCheckError({});
    setNameCheckResult(null);
    // Only check once every required field is filled (and the first ID is long enough to be real).
    // Name lookup runs for signed-in buyers; a guest's IDs are kept and checked right after sign-in.
    if (!user) { setNameCheckLoading(false); return; }
    const first = kgFields[0];
    if (!first || kgMissingField(kgFields, kgValues) || (kgValues[first.key] || "").trim().length < 4) { setNameCheckLoading(false); return; }
    let cancelled = false;
    setNameCheckLoading(true);
    const t = setTimeout(async () => {
      try {
        const { data, error } = await supabase.functions.invoke("kgameshop-order", {
          body: { action: "check_player", game: selectedGameCategory, ...kgFieldBody() },
        });
        if (cancelled) return;
        const d: any = data || {};
        if (error || !d.ok) setNameCheckResult({ ok: false, message: d.message || "Player not found" });
        else if (!d.can_pay) setNameCheckResult({ ok: false, name: d.username, message: d.message || `${d.username}: cannot be topped up` });
        else setNameCheckResult({ ok: true, name: d.username });
      } catch {
        if (!cancelled) setNameCheckResult({ ok: false, message: "Cannot retrieve game name" });
      } finally {
        if (!cancelled) setNameCheckLoading(false);
      }
    }, 900);
    return () => { cancelled = true; clearTimeout(t); };
  }, [kgValues, kgFieldsKey, selectedGameCategory, selectedIsKg, user?.id]);

  // Auto check the in-game name whenever the player enters valid credentials
  useEffect(() => {
    if (selectedIsKg) return;
    const key = nicknameGameKey(selectedGameCategory);
    const id = gameId.trim();
    const zone = serverId.trim();
    const zoneNeeded = !!GAME_CATEGORIES.find((g) => g.id === selectedGameCategory)?.requiresServerId;

    setNameCheckError({});
    if (!key || !/^\d{4,15}$/.test(id) || (zoneNeeded && !/^\d{1,5}$/.test(zone))) {
      setNameCheckResult(null);
      setNameCheckLoading(false);
      return;
    }

    let cancelled = false;
    setNameCheckLoading(true);
    const t = setTimeout(async () => {
      try {
        const projectRef = "ojoenxchuzqonpixomkl";
        const res = await fetch(
          `https://${projectRef}.supabase.co/functions/v1/ml-nickname?game=${key}&id=${encodeURIComponent(id)}&zone=${encodeURIComponent(zone)}`,
        );
        const data = await res.json();
        if (cancelled) return;
        if (data?.success && data?.name) {
          setNameCheckResult({ ok: true, name: data.name });
        } else {
          setNameCheckResult({ ok: false, message: data?.message || "Player not found" });
        }
      } catch {
        if (!cancelled) setNameCheckResult({ ok: false, message: "Cannot retrieve game name" });
      } finally {
        if (!cancelled) setNameCheckLoading(false);
      }
    }, 600);

    return () => { cancelled = true; clearTimeout(t); };
  }, [gameId, serverId, selectedGameCategory, GAME_CATEGORIES, selectedIsKg]);


  const handleCopyName = async () => {
    if (!nameCheckResult?.name) return;
    try {
      await navigator.clipboard.writeText(nameCheckResult.name);
      toast({ title: "Copied", description: "Player name copied to clipboard" });
    } catch {}
  };

  const [filterLoading, setFilterLoading] = useState(false);
  const [walletBalance, setWalletBalance] = useState<number>(0);
  const { toast } = useToast();
  


  useEffect(() => {
    loadProducts();
    if (user) {
      loadOrders();
      loadWalletBalance();
    }
  }, [user]);

  // Reset diamond tier when switching games (must be before any early return)
  useEffect(() => { setSelectedDiamondTier(null); }, [selectedGameCategory]);

  // Mobile operators (admin-managed)
  useEffect(() => {
    (supabase as any)
      .from("mobile_operators")
      .select("name,logo_url,display_order")
      .eq("is_active", true)
      .order("display_order", { ascending: true })
      .then(({ data }: any) => {
        if (data && data.length) setOperators(data);
      });
  }, []);

  // Digital product categories for the Digital tab
  useEffect(() => {
    (supabase as any)
      .from("digital_categories")
      .select("id,name,icon,display_order")
      .eq("is_active", true)
      .order("display_order", { ascending: true })
      .then(({ data }: any) => { if (data) setDigitalCats(data); });
  }, []);

  // View mode: "shop" (Digital + Mobile) via /game?view=shop, otherwise game shop
  const shopMode = searchParams.get("view") === "shop" || isDigitalVpsProduct({ id: searchParams.get("g") || "" });
  const selectedDigital = isDigitalVpsProduct({ id: selectedGameCategory || "" });

  useEffect(() => {
    if (shopMode) {
      if (activeCategory !== "digital" && activeCategory !== "mobile") {
        setActiveCategory(digitalProductsEnabled ? "digital" : "mobile");
      }
    } else if (activeCategory === "digital" || activeCategory === "mobile") {
      setActiveCategory("games");
      if (selectedDigital) setSelectedGameCategory(null);
    }
  }, [shopMode, digitalProductsEnabled]);


  // Deep link: /game?g=<category> selects a game, /game?g= shows the game list
  useEffect(() => {
    if (!searchParams.has("g")) {
      if (searchParams.get("view") === "shop") setSelectedGameCategory(null);
      return;
    }
    const g = searchParams.get("g") || "";
    setActiveCategory(isDigitalVpsProduct({ id: g }) ? "digital" : "games");
    setSelectedGameCategory(g || null);
    const q = searchParams.get("q");
    if (q !== null) setGameSearch(q);
  }, [searchParams]);


  // Persist filter selections
  useEffect(() => { localStorage.setItem("shopActiveTab", activeCategory); }, [activeCategory]);
  useEffect(() => {
    if (selectedGameCategory) localStorage.setItem("shopGameCat", selectedGameCategory);
    else localStorage.removeItem("shopGameCat");
  }, [selectedGameCategory]);
  useEffect(() => {
    if (selectedMobileService) localStorage.setItem("shopMobileCat", selectedMobileService);
    else localStorage.removeItem("shopMobileCat");
  }, [selectedMobileService]);
  useEffect(() => {
    if (selectedOperator) localStorage.setItem("shopMobileOperator", selectedOperator);
    else localStorage.removeItem("shopMobileOperator");
  }, [selectedOperator]);

  // Brief shimmer when switching mobile/game filters for snappier feedback
  useEffect(() => {
    setFilterLoading(true);
    const t = setTimeout(() => setFilterLoading(false), 280);
    return () => clearTimeout(t);
  }, [selectedGameCategory, selectedMobileService, selectedOperator, activeCategory]);

  // If admin turns a shop section off, never leave the user on that tab
  useEffect(() => {
    if (!mobileServicesEnabled && activeCategory === "mobile") {
      setActiveCategory(shopMode && digitalProductsEnabled ? "digital" : "games");
    }
    if (!digitalProductsEnabled && activeCategory === "digital") {
      setActiveCategory(shopMode && mobileServicesEnabled ? "mobile" : "games");
    }
  }, [mobileServicesEnabled, digitalProductsEnabled, activeCategory, shopMode]);

  const loadWalletBalance = async () => {
    if (!user) return;
    const { data } = await supabase
      .from('profiles')
      .select('wallet_balance')
      .eq('id', user.id)
      .single();
    setWalletBalance(data?.wallet_balance || 0);
  };

  const loadProducts = async () => {
    const { data, error } = await supabase
      .from("products")
      .select("*")
      .order("price", { ascending: true });

    if (!error && data) {
      setProducts(data);
    }
    setLoading(false);
  };

  const loadOrders = async () => {
    if (!user) return;

    const { data, error } = await supabase
      .from("orders")
      .select(`
        *,
        products (
          name,
          image_url,
          category
        )
      `)
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(20);

    if (!error && data) {
      setOrders(data as Order[]);
    }
  };

  const isGameProduct = (category: string) => {
    return GAME_CATEGORIES.some(cat => cat.id === category);
  };

  const isMobileProduct = (category: string) => {
    return MOBILE_CATEGORIES.some(cat => cat.id === category);
  };

  // Admin decides per game whether a Server / Zone ID is needed; KGameShop uses the server schema
  const requiresServerId = (category: string) => {
    const g = GAME_CATEGORIES.find((x) => x.id === category);
    if (g?.source === "kgameshop") return (kgFields?.length ?? 1) > 1;
    return !!g?.requiresServerId;
  };

  const getFilteredProducts = () => {
    if (activeCategory === "games") {
      if (selectedGameCategory) {
        return products.filter(p => p.category === selectedGameCategory);
      }
      return products.filter(p => isGameProduct(p.category));
    } else if (activeCategory === "mobile") {
      let list = products.filter(p => isMobileProduct(p.category));
      if (selectedMobileService) {
        list = list.filter(p => p.category === selectedMobileService);
      }
      if (selectedOperator) {
        list = list.filter(p => matchesOperator(p.name, selectedOperator));
      }
      return list;
    }
    return products;
  };

  // Guest pressed Buy: keep everything they chose, then show the sign-in screen. No order is created here.
  const sendGuestToLogin = (product: Product) => {
    const inGame = activeCategory !== "mobile" && selectedGameCategory;
    savePendingCheckout<PendingGameCheckout>("/game", {
      category: inGame ? selectedGameCategory : searchParams.get("g") || null,
      product, gameId, serverId, cocIdType, phoneNumber, kgValues,
    });
    const returnTo = inGame
      ? `/game?g=${encodeURIComponent(selectedGameCategory!)}`
      : `${window.location.pathname}${window.location.search}`;
    toast({ title: "Sign in to continue", description: "Your selection is saved. Sign in to review and confirm your order." });
    navigate(loginUrl(returnTo));
  };

  // After sign-in, reopen the order review with the saved package; the buyer still has to confirm.
  useEffect(() => {
    const saved = pendingRef.current;
    if (!saved || !user || loading) return;
    pendingRef.current = null;
    clearPendingCheckout();
    if (!saved.product) return;
    const fresh = saved.product.kg ? null : products.find((x) => x.id === saved.product.id);
    setSelectedProduct((fresh || saved.product) as Product);
    setShowPurchaseDialog(true);
  }, [user, loading, products]);

  const handleBuyClick = (product: Product) => {
    if (!user) return sendGuestToLogin(product);
    setSelectedProduct(product);
    setShowPurchaseDialog(true);
    setGameId("");
    setServerId("");
    setPhoneNumber("");
  };

  const handleQuickBuy = async () => {
    if (!selectedProduct || !user) return;

    // Validate based on product type
    if (isGameProduct(selectedProduct.category)) {
      const kgMissing = kgFields && (selectedProduct as any).kg ? kgMissingField(kgFields, kgValues) : undefined;
      if (kgMissing) {
        toast({ title: "Error", description: `Please enter your ${kgMissing.label}`, variant: "destructive" });
        return;
      }
      // All games require Player ID
      if (!kgFields && !gameId) {
        toast({
          title: "Error",
          description: `Please enter your ${idLabel(selectedProduct.category)}`,

          variant: "destructive",
        });
        return;
      }
      // Clash of Clans: validate Supercell ID (email) or Player Tag pattern
      if (isCoc(selectedProduct.category)) {
        const value = gameId.trim();
        if (cocIdType === "supercell") {
          if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)) {
            toast({
              title: "Invalid Supercell ID",
              description: "Please enter a valid email address (e.g. you@example.com)",
              variant: "destructive",
            });
            return;
          }
        } else if (!/^#?[0289PYLQGRJCUV]{6,12}$/i.test(value)) {
          toast({
            title: "Invalid Player Tag",
            description: "Player Tag must look like #XXXXXXXX (letters and numbers only)",
            variant: "destructive",
          });
          return;
        }
      }
      // Only MLBB requires Server ID
      if (!kgFields && requiresServerId(selectedProduct.category) && !serverId) {
        toast({
          title: "Error",
          description: "Please enter your Server ID",
          variant: "destructive",
        });
        return;
      }
    } else if (isMobileProduct(selectedProduct.category)) {
      // Phone Top-up and Data Plans require phone number
      if (!phoneNumber) {
        toast({
          title: "Error",
          description: "Please enter your phone number",
          variant: "destructive",
        });
        return;
      }
    }

    // Check wallet balance
    if (walletBalance < selectedProduct.price) {
      toast({
        title: "Insufficient Balance",
        description: "Please top up your wallet to make this purchase",
        variant: "destructive",
      });
      return;
    }

    setPurchasing(true);

    try {
      const kg = (selectedProduct as any).kg as { game: string; product_id: string } | undefined;
      if (kg) {
        if (nameCheckLoading || !nameCheckResult?.ok) {
          toast({
            title: "Player not verified",
            description: nameCheckLoading ? "Checking player name, please wait…" : nameCheckResult?.message || "Enter a valid Player ID to verify the player name",
            variant: "destructive",
          });
          setPurchasing(false);
          return;
        }
        const { data, error } = await supabase.functions.invoke("kgameshop-order", {
          body: {
            game: kg.game,
            product_id: kg.product_id,
            ...kgFieldBody(),
            player_name: nameCheckResult?.ok ? nameCheckResult.name ?? null : null,
            icon: selectedProduct.image_url,
          },
        });
        if (error) {
          let msg = error.message;
          try { const b = await (error as any).context?.json?.(); if (b?.error) msg = b.error; } catch { /* keep default */ }
          throw new Error(msg);
        }
        if ((data as any)?.error) throw new Error((data as any).error);
        setWalletBalance(Number((data as any).new_balance ?? walletBalance - selectedProduct.price));
        setShowPurchaseDialog(false);
        setShowSuccessDialog(true);
        loadOrders();
        loadProducts();
        setPurchasing(false);
        return;
      }
      const { data: rpcData, error: rpcError } = await supabase.rpc("purchase_product_wallet", {
        p_product_id: selectedProduct.id,
        p_quantity: 1,
        p_game_id: isGameProduct(selectedProduct.category)
          ? isCoc(selectedProduct.category)
            ? cocIdType === "supercell"
              ? gameId.trim().toLowerCase()
              : `#${gameId.trim().replace(/^#/, "").toUpperCase()}`
            : gameId
          : null,
        // For Clash of Clans we store which ID type the buyer chose
        p_server_id: isCoc(selectedProduct.category)
          ? cocIdType
          : requiresServerId(selectedProduct.category)
            ? serverId
            : null,
        p_phone_number: isMobileProduct(selectedProduct.category) ? phoneNumber : null,
        p_plan_id: null,
        p_plan_name: null,
        p_player_name: nameCheckResult?.ok ? nameCheckResult.name ?? null : null,
        p_delivery_address: "",
      });

      if (rpcError) throw rpcError;

      const newBalance = Number((rpcData as any)?.[0]?.new_balance ?? walletBalance - selectedProduct.price);
      setWalletBalance(newBalance);
      setShowPurchaseDialog(false);
      setShowSuccessDialog(true);
      loadOrders();
    } catch (error: any) {
      toast({
        title: "Purchase failed",
        description: error.message,
        variant: "destructive",
      });
    }

    setPurchasing(false);
  };

  const getDiscountPercent = (product: Product) => {
    if (product.original_price && product.original_price > product.price) {
      return Math.round((1 - product.price / product.original_price) * 100);
    }
    return 0;
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
      pending: "secondary",
      approved: "default",
      finished: "default",
      rejected: "destructive",
    };
    return <Badge variant={variants[status] || "outline"}>{status}</Badge>;
  };

  if (loading) {
    return (
      <MobileLayout>
        <div className="min-h-screen bg-background pb-24">
          <div className="max-w-screen-xl mx-auto p-4">
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
              {[...Array(6)].map((_, i) => (
                <div 
                  key={i} 
                  className="h-48 bg-muted animate-pulse rounded-xl" 
                  style={{ animationDelay: `${i * 100}ms` }}
                />
              ))}
            </div>
          </div>
        </div>


      </MobileLayout>
    );
  }

  const filteredProducts = getFilteredProducts();

  // For new layout: track inline player credentials
  const selectedGame =
    GAME_CATEGORIES.find(g => g.id === selectedGameCategory) ||
    GAME_CATEGORIES[0] || { id: "", name: "", icon: Diamond, color: "text-primary", image: FALLBACK_GAME_IMAGE, requiresServerId: false, nicknameKey: null, cardStyle: "default", cardAccent: "#F5B301", showDiscountBadge: true, priceSuffix: "MMK", source: "manual", apiSlug: "" };
  const cardStyle = (selectedGame as any).cardStyle || "default";
  const cardAccent = (selectedGame as any).cardAccent || "#F5B301";
  const showDiscountBadge = (selectedGame as any).showDiscountBadge !== false;
  const priceSuffix = (selectedGame as any).priceSuffix || "MMK";
  const gameProducts = products
    .filter(p => p.category === selectedGame.id)
    .sort((a, b) => a.price - b.price);
  const needsServer = requiresServerId(selectedGame.id);
  const visibleGames = GAME_CATEGORIES.filter((game) =>
    !isDigitalVpsProduct(game) && game.name.toLocaleLowerCase().includes(gameSearch.trim().toLocaleLowerCase())
  );





  // Clash of Clans uses a player tag or a Supercell ID (email)
  const isCoc = (cat: string | null | undefined) => cat === "Clash of Clans";
  const idLabel = (cat: string | null | undefined) =>
    isTelegramProduct ? "Telegram username" :
    kgFields?.[0] ? kgFields[0].label :
    isCoc(cat) ? (cocIdType === "supercell" ? "Supercell ID (Email)" : "Player Tag") : "Player ID";
  const idPlaceholder = (cat: string | null | undefined) =>
    isTelegramProduct ? "@username" :
    kgFields?.[0]?.placeholder ? kgFields[0].placeholder :
    isCoc(cat) ? (cocIdType === "supercell" ? "you@example.com" : "#XXXXXXXX") : "12345678";
  const serverLabel = kgFields?.[1]?.label ?? "Server ID";
  const serverPlaceholder = kgFields?.[1]?.placeholder ?? "1234";


  // Tier classification for diamond/UC packages
  const COC_TIER_NAMES: Record<string, string> = {
    special: "Skins",
    starter: "Sceneries",
    popular: "Gold Pass",
    pro: "Event Pass",
    gems: "Gems",
  };
  // Noun used in the "Select ..." heading, per game
  const itemNoun = (cat: string | null | undefined) => {
    if (isTelegramProduct) return "Stars and Premium";
    const c = (cat || "").toLowerCase();
    if (c.includes("clash of clans")) return "Items";
    if (c.includes("honor of kings") || c.includes("hok")) return "Tokens";
    if (c.includes("pubg")) return "UC";
    return "Diamonds";
  };
  const DIAMOND_TIERS = [
    { key: "special", name: "Special Offers", emoji: "🎁", chipIcon: Gift,     gradient: "from-pink-500/15 via-rose-500/10 to-pink-500/5",     ring: "ring-pink-500/30",     text: "text-pink-600 dark:text-pink-400" },
    { key: "starter", name: "Starter Packs",  emoji: "✨", chipIcon: Sparkles, gradient: "from-sky-500/15 via-cyan-500/10 to-sky-500/5",       ring: "ring-sky-500/30",      text: "text-sky-600 dark:text-sky-400" },
    { key: "popular", name: "Popular Packs",  emoji: "💎", chipIcon: Diamond,  gradient: "from-violet-500/15 via-indigo-500/10 to-violet-500/5", ring: "ring-violet-500/30", text: "text-violet-600 dark:text-violet-400" },
    { key: "pro",     name: "Pro Packs",      emoji: "🔥", chipIcon: Zap,      gradient: "from-amber-500/15 via-orange-500/10 to-amber-500/5", ring: "ring-amber-500/30",    text: "text-amber-600 dark:text-amber-400" },
    { key: "gems",    name: "Gems",           emoji: "💎", chipIcon: Diamond,  gradient: "from-emerald-500/15 via-teal-500/10 to-emerald-500/5", ring: "ring-emerald-500/30",  text: "text-emerald-600 dark:text-emerald-400" },
    { key: "mega",    name: "Mega Packs",     emoji: "👑", chipIcon: Percent,  gradient: "from-yellow-400/20 via-amber-500/10 to-yellow-400/5", ring: "ring-yellow-500/30",  text: "text-yellow-600 dark:text-yellow-400" },
  ] as const;

  const tierOf = (p: Product): string => {
    // Admin-controlled tier takes precedence
    if (p.diamond_tier && DIAMOND_TIERS.some(t => t.key === p.diamond_tier)) {
      return p.diamond_tier as string;
    }
    const name = p.name.trim();
    if (/pass|bonus|\+|special|weekly|monthly|wp|tp/i.test(name)) return "special";
    const n = parseInt(name.replace(/\D/g, ""), 10);
    if (!n) return "special";
    const isMLBB = selectedGame.id === "MLBB Diamonds";
    if (isMLBB) {
      if (n <= 100) return "starter";
      if (n <= 500) return "popular";
      if (n <= 2000) return "pro";
      return "mega";
    }
    if (n <= 180) return "starter";
    if (n <= 600) return "popular";
    if (n <= 1800) return "pro";
    return "mega";
  };


  const groupedDiamonds = DIAMOND_TIERS
    .map(tier => ({
      ...tier,
      name: isCoc(selectedGame.id) ? (COC_TIER_NAMES[tier.key] || tier.name) : tier.name,
      items: gameProducts.filter(p => tierOf(p) === tier.key),
    }))
    .filter(g => g.items.length > 0);

  const visibleGroups = selectedDiamondTier
    ? groupedDiamonds.filter(g => g.key === selectedDiamondTier)
    : groupedDiamonds;


  // One KGameShop account input, rendered from API field metadata (same markup as the fixed ID boxes).
  const renderKgField = (f: KgField, i: number, inDialog: boolean) => {
    const tone = i === 0 ? "primary" : "accent";
    const inputId = inDialog ? `kg-${f.key}` : undefined;
    const value = kgValues[f.key] || "";
    const set = (v: string) => setKgValues((prev) => ({ ...prev, [f.key]: v }));
    const inputClass = cn(
      "h-12 pl-10 pr-4 rounded-xl bg-background/60 border-border/60 focus-visible:ring-2 transition-all duration-300 text-base font-semibold tracking-wide",
      tone === "primary" ? "focus-visible:border-primary/50 focus-visible:ring-primary/20" : "focus-visible:border-accent/50 focus-visible:ring-accent/20",
      !inDialog && "placeholder:font-normal",
    );
    const type = (f.type || "text").toLowerCase();
    return (
      <div key={f.key} className={inDialog ? "space-y-2" : "space-y-1.5"}>
        <div className="flex items-center gap-2 mb-1">
          <div className={cn("h-5 w-5 rounded-md flex items-center justify-center", tone === "primary" ? "bg-primary/15" : "bg-accent/15")}>
            {i === 0 ? (
              <svg viewBox="0 0 24 24" className="h-3 w-3 text-primary" fill="none" stroke="currentColor" strokeWidth="2.5"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-3.3 2.7-6 6-6h4c3.3 0 6 2.7 6 6"/></svg>
            ) : (
              <svg viewBox="0 0 24 24" className="h-3 w-3 text-accent" fill="none" stroke="currentColor" strokeWidth="2.5"><rect x="2" y="2" width="20" height="8" rx="2"/><rect x="2" y="14" width="20" height="8" rx="2"/></svg>
            )}
          </div>
          <Label htmlFor={inputId} className={cn("text-xs font-semibold", !inDialog && "text-foreground/90")}>
            {f.label}{inDialog && f.required !== false ? " *" : ""}
          </Label>
        </div>
        <div className="relative group/input">
          {f.options?.length ? (
            <select
              id={inputId}
              aria-label={f.label}
              value={value}
              onChange={(e) => set(e.target.value)}
              className={cn(inputClass, "w-full border focus-visible:outline-none")}
            >
              <option value="">{f.placeholder || `Select ${f.label}`}</option>
              {f.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          ) : (
            <Input
              id={inputId}
              aria-label={f.label}
              type={["number", "email", "tel", "password"].includes(type) ? type : "text"}
              inputMode={type === "number" ? "numeric" : undefined}
              placeholder={f.placeholder}
              value={value}
              onChange={(e) => set(e.target.value)}
              className={inputClass}
            />
          )}
          <div className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none">
            {i === 0 ? (
              <Gamepad2 className="h-4 w-4 text-muted-foreground group-focus-within/input:text-primary transition-colors duration-300" />
            ) : (
              <svg viewBox="0 0 24 24" className="h-4 w-4 text-muted-foreground group-focus-within/input:text-accent transition-colors duration-300" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="3"/><path d="M12 2v4m0 12v4M2 12h4m12 0h4"/></svg>
            )}
          </div>
        </div>
      </div>
    );
  };

  const handleSelectPackage = (product: Product) => {
    if (kgFields) {
      const missing = kgMissingField(kgFields, kgValues);
      if (missing) {
        toast({ title: `${missing.label} required`, description: `Please enter your ${missing.label}`, variant: "destructive" });
        return;
      }
      if (!user) return sendGuestToLogin(product);
      setSelectedProduct(product);
      setShowPurchaseDialog(true);
      return;
    }
    if (!gameId) {
      toast({ title: `${idLabel(selectedGame?.id)} required`, description: `Please enter your ${idLabel(selectedGame?.id)}`, variant: "destructive" });
      return;
    }
    if (needsServer && !serverId) {
      toast({ title: "Server ID required", description: "Please enter your Server ID", variant: "destructive" });
      return;
    }
    if (!user) return sendGuestToLogin(product);
    setSelectedProduct(product);
    setShowPurchaseDialog(true);
  };

  return (
    <AnimatedPage>
    <MobileLayout>
      {/* Premium Header */}
      <header className="sticky top-0 z-40 bg-background/85 backdrop-blur-xl border-b border-border/40 lg:hidden">
        <div className="flex items-center justify-between px-4 h-14">
          <button
            onClick={() => window.history.back()}
            className="h-10 w-10 -ml-2 inline-flex items-center justify-center rounded-full hover:bg-muted transition-colors"
            aria-label="Back"
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>
          </button>
          <h1 className="text-lg font-display font-bold tracking-tight">{shopMode ? "Shop" : "Game Shop"}</h1>
          <div className="inline-flex items-center gap-1.5 h-9 px-3 rounded-full bg-card border border-border shadow-sm">
            <CreditCard className="h-4 w-4 text-primary" />
            <span className="text-sm font-bold tabular-nums">{walletBalance.toLocaleString()}</span>
            <span className="text-[10px] font-semibold text-muted-foreground">MMK</span>
          </div>
        </div>
      </header>

      {/* Desktop page banner */}
      <section className="hidden lg:block bg-nav text-nav-foreground">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-6 px-8 py-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-nav-active">
              {shopMode ? "Digital & Mobile" : "Game Top-Up"}
            </p>
            <h1 className="mt-1 text-3xl font-display font-black tracking-tight">
              {shopMode ? "Shop" : selectedGameCategory ? selectedGame.name : "Choose your game"}
            </h1>
            <p className="mt-1 text-sm text-nav-muted">
              {shopMode ? "Gift cards, phone top-up and data plans" : "Instant delivery · Official rates · Secure wallet payment"}
            </p>
          </div>
          <div className="flex items-center gap-3 rounded-2xl border border-nav-foreground/15 bg-nav-foreground/5 px-5 py-3">
            <CreditCard className="h-5 w-5 text-nav-active" />
            <div className="leading-tight">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-nav-muted">Wallet balance</p>
              <p className="text-lg font-bold tabular-nums">{walletBalance.toLocaleString()} <span className="text-xs text-nav-muted">MMK</span></p>
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-screen-md lg:max-w-6xl mx-auto p-4 pb-28 space-y-5 lg:pt-8 lg:pb-8">
        <Tabs value={activeCategory} className="w-full" onValueChange={(v) => setActiveCategory(v)}>
          <TabsList className={cn("grid w-full mb-2 h-11 bg-card/60 border border-border/50", shopMode ? ((mobileServicesEnabled ? 1 : 0) + (digitalProductsEnabled ? 1 : 0) >= 2 ? "grid-cols-2" : "grid-cols-1") : "grid-cols-2")}>
            {!shopMode && (
              <TabsTrigger value="games" className="gap-2 text-xs font-medium data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
                <Gamepad2 className="h-3.5 w-3.5" /> Games
              </TabsTrigger>
            )}
            {shopMode && digitalProductsEnabled && (
              <TabsTrigger value="digital" className="gap-2 text-xs font-medium data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
                <ShoppingBag className="h-3.5 w-3.5" /> Digital
              </TabsTrigger>
            )}
            {shopMode && mobileServicesEnabled && (
              <TabsTrigger value="mobile" className="gap-2 text-xs font-medium data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
                <Smartphone className="h-3.5 w-3.5" /> Mobile
              </TabsTrigger>
            )}
            {!shopMode && (
              <TabsTrigger value="orders" className="gap-2 text-xs font-medium data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
                <History className="h-3.5 w-3.5" /> Orders
              </TabsTrigger>
            )}
          </TabsList>

          <TabsContent value={shopMode && selectedDigital ? "digital" : "games"} className="space-y-5 mt-3">
            {!selectedGameCategory ? (
              <section className="space-y-3">
                <div className="text-center">
                  <h2 className="text-base font-display font-bold tracking-tight">Choose a Game</h2>
                  <p className="text-[11px] text-muted-foreground">Instant top-up, official rates</p>
                </div>
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    value={gameSearch}
                    onChange={(event) => setGameSearch(event.target.value)}
                    placeholder="Search games by name"
                    aria-label="Search games by name"
                    className="h-11 rounded-xl pl-9"
                  />
                </div>
                <div className="grid grid-cols-4 gap-2 sm:grid-cols-5 lg:grid-cols-6 lg:gap-4 xl:grid-cols-7">
                  {visibleGames.map((cat, i) => (
                    <button
                      key={cat.id}
                      onClick={() => {
                        if (isMobileLegendsGame({ category_key: cat.id, name: cat.name })) window.__lovableEvents?.track?.("project.mlbb_game_clicked", { placement: "view_all", game: cat.id, position: i + 1 });
                        setSelectedGameCategory(cat.id);
                      }}
                      className="group flex min-w-0 flex-col items-center gap-1.5 rounded-xl bg-card border border-border/60 p-1.5 text-center hover:border-primary/40 hover:shadow-lg transition-all lg:rounded-2xl lg:p-2 lg:gap-2 lg:hover:-translate-y-1 lg:duration-300"
                    >
                      <div className="w-full aspect-square rounded-lg overflow-hidden bg-muted lg:rounded-xl">
                        <img src={cat.image} alt={cat.name} loading="lazy" className="w-full h-full object-cover lg:transition-transform lg:duration-500 lg:group-hover:scale-110" />
                      </div>
                      <p className="line-clamp-2 min-h-7 w-full text-[10px] font-bold leading-tight lg:text-sm lg:min-h-10">{cat.name}</p>
                    </button>
                  ))}
                </div>
                {visibleGames.length === 0 && (
                  <div className="py-10 text-center text-sm text-muted-foreground">No games match “{gameSearch.trim()}”</div>
                )}
              </section>
            ) : (
              <>
            {/* Selected game header */}
            <section>
              <div className="flex items-center gap-3 rounded-2xl bg-card border-2 border-primary/50 p-3 shadow-[0_0_0_4px_hsl(var(--primary)/0.08)]">
                <div className="w-14 h-14 rounded-xl overflow-hidden bg-muted shrink-0">
                  <img src={selectedGame.image} alt={selectedGame.name} className="w-full h-full object-cover" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className={cn("text-sm font-bold truncate", isCoc(selectedGame.id) && "font-coc text-coc-outline")}>{selectedGame.name}</p>
                  <span className="inline-flex items-center gap-1 mt-1 px-2.5 py-0.5 rounded-full bg-primary text-primary-foreground text-[10px] font-bold">
                    <Zap className="h-2.5 w-2.5" /> Instant
                  </span>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setSelectedGameCategory(null);
                    setNameCheckResult(null);
                    setNameCheckError({});
                  }}
                  className="shrink-0 h-8 rounded-full text-xs"
                >
                  Change
                </Button>
              </div>
            </section>
            {MLBB_GAME_IDS.includes(selectedGame.id) && (
              <section><MlbbEventsEntry /></section>
            )}

            {/* Player Credentials */}
            <section className="relative overflow-hidden rounded-2xl bg-card/80 backdrop-blur-md border border-border/50 p-4 space-y-4 shadow-lg shadow-primary/5">
              <div className="absolute top-0 left-0 right-0 h-px bg-gradient-to-r from-transparent via-primary/30 to-transparent" />
              <div className="flex items-center gap-2.5">
                <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center shadow-glow">
                  <Gamepad2 className="h-[18px] w-[18px] text-primary" />
                </div>
                <div>
                  <h3 className="font-display font-bold text-sm">{isTelegramProduct ? "Telegram Account" : "Player Credentials"}</h3>
                  <p className="text-[10px] text-muted-foreground">{isTelegramProduct ? "Enter your Telegram username" : "Enter your game account details"}</p>
                </div>
              </div>
              {isCoc(selectedGame.id) && (
                <div className="mb-3 grid grid-cols-2 gap-2 p-1 rounded-xl bg-muted/50 border border-border/50">
                  {([
                    { key: "tag", label: "Player Tag" },
                    { key: "supercell", label: "Supercell ID" },
                  ] as const).map((opt) => (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => { setCocIdType(opt.key); setGameId(""); }}
                      className={cn(
                        "h-9 rounded-lg text-xs font-semibold transition-all",
                        cocIdType === opt.key
                          ? "bg-primary text-primary-foreground shadow"
                          : "text-muted-foreground hover:text-foreground"
                      )}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              )}
              <div className={cn("grid gap-3", (kgFields ? kgFields.length > 1 : needsServer) ? "grid-cols-2" : "grid-cols-1")}>

              {kgFields ? kgFields.map((f, i) => renderKgField(f, i, false)) : (<>
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 mb-1">
                  <div className="h-5 w-5 rounded-md bg-primary/15 flex items-center justify-center">
                    <svg viewBox="0 0 24 24" className="h-3 w-3 text-primary" fill="none" stroke="currentColor" strokeWidth="2.5"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-3.3 2.7-6 6-6h4c3.3 0 6 2.7 6 6"/></svg>
                  </div>
                  <Label className="text-xs font-semibold text-foreground/90">{idLabel(selectedGame.id)}</Label>
                </div>
                <div className="relative group/input">
                  <Input
                    placeholder={idPlaceholder(selectedGame.id)}
                    value={gameId}
                    onChange={(e) => setGameId(e.target.value)}
                    className="h-12 pl-10 pr-4 rounded-xl bg-background/60 border-border/60 focus-visible:border-primary/50 focus-visible:ring-2 focus-visible:ring-primary/20 transition-all duration-300 text-base font-semibold tracking-wide placeholder:font-normal"
                  />
                  <div className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none">
                    <Gamepad2 className="h-4 w-4 text-muted-foreground group-focus-within/input:text-primary transition-colors duration-300" />
                  </div>
                </div>
              </div>
              {needsServer && (
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 mb-1">
                    <div className="h-5 w-5 rounded-md bg-accent/15 flex items-center justify-center">
                      <svg viewBox="0 0 24 24" className="h-3 w-3 text-accent" fill="none" stroke="currentColor" strokeWidth="2.5"><rect x="2" y="2" width="20" height="8" rx="2"/><rect x="2" y="14" width="20" height="8" rx="2"/></svg>
                    </div>
                    <Label className="text-xs font-semibold text-foreground/90">{serverLabel}</Label>
                  </div>
                  <div className="relative group/input">
                    <Input
                      placeholder={serverPlaceholder}
                      value={serverId}
                      onChange={(e) => setServerId(e.target.value)}
                      className="h-12 pl-10 pr-4 rounded-xl bg-background/60 border-border/60 focus-visible:border-accent/50 focus-visible:ring-2 focus-visible:ring-accent/20 transition-all duration-300 text-base font-semibold tracking-wide placeholder:font-normal"
                    />
                    <div className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none">
                      <svg viewBox="0 0 24 24" className="h-4 w-4 text-muted-foreground group-focus-within/input:text-accent transition-colors duration-300" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="3"/><path d="M12 2v4m0 12v4M2 12h4m12 0h4"/></svg>
                    </div>
                  </div>
                </div>
              )}
              </>)}
              </div>

              {(
                <div className="space-y-3 mt-3">
                  {/* Inline validation errors */}
                  {(nameCheckError.id || nameCheckError.server) && (
                    <div className="flex flex-col gap-1">
                      {nameCheckError.id && (
                        <p className="text-[11px] text-destructive flex items-center gap-1"><AlertCircle className="h-3 w-3" />{nameCheckError.id}</p>
                      )}
                      {nameCheckError.server && (
                        <p className="text-[11px] text-destructive flex items-center gap-1"><AlertCircle className="h-3 w-3" />{nameCheckError.server}</p>
                      )}
                    </div>
                  )}

                  {/* Auto game name checker status */}
                  {nameCheckLoading && (
                    <p className="text-[11px] text-muted-foreground flex items-center gap-1.5">
                      <Loader2 className="h-3.5 w-3.5 animate-spin" /> Checking player name...
                    </p>
                  )}


                  {/* Result Card */}
                  {nameCheckResult && (
                    <motion.div
                      initial={{ opacity: 0, y: 8, scale: 0.98 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      transition={{ duration: 0.25, ease: "easeOut" }}
                      className={cn(
                        "rounded-xl border p-3.5",
                        nameCheckResult.ok
                          ? "border-primary/30 bg-gradient-to-br from-primary/10 via-primary/5 to-transparent"
                          : "border-destructive/30 bg-destructive/5"
                      )}
                    >
                      {nameCheckResult.ok ? (
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="shrink-0 h-9 w-9 rounded-lg bg-primary/15 flex items-center justify-center">
                              <CheckCircle2 className="h-4 w-4 text-primary" />
                            </div>
                            <div className="min-w-0">
                              <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">Player Name</p>
                              <p className="text-sm font-bold truncate">{nameCheckResult.name}</p>
                            </div>
                          </div>
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            onClick={handleCopyName}
                            className="shrink-0 h-8 px-2.5 rounded-lg"
                          >
                            <Copy className="h-3.5 w-3.5" /> Copy
                          </Button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2.5">
                          <AlertCircle className="h-4 w-4 text-destructive shrink-0" />
                          <p className="text-xs text-destructive font-medium">
                            {nameCheckResult.message || "Cannot retrieve game name"}
                          </p>
                        </div>
                      )}
                    </motion.div>
                  )}
                </div>
              )}

              <div className="rounded-xl border border-primary/20 bg-gradient-to-br from-primary/8 via-primary/3 to-transparent p-3.5 flex items-start gap-3">
                <div className="shrink-0 w-7 h-7 rounded-lg bg-primary/15 flex items-center justify-center mt-0.5">
                  <Sparkles className="h-3.5 w-3.5 text-primary" />
                </div>
                <p className="text-[11px] text-muted-foreground leading-relaxed">
                  {isTelegramProduct ? "Check your Telegram username carefully before confirming your purchase." : "Diamonds will be sent instantly to your in-game mailbox after payment confirmation."}
                </p>
              </div>

            </section>

            {/* Select Diamonds */}
            <section>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center shadow-glow">
                    <Diamond className="h-4 w-4 text-primary" />
                  </div>
                  <h3 className="text-sm font-semibold">Select {itemNoun(selectedGame.id)}</h3>
                </div>
                <span className="text-[11px] text-muted-foreground">{selectedGame.name}</span>
              </div>

              {selectedGame.source === "kgameshop" ? (
                <KGameShopProducts
                  game={(selectedGame as any).apiSlug || selectedGame.id}
                  category={selectedGame.id}
                  icon={selectedGame.image}
                  saved={products.filter((p: any) => p.kgameshop_enabled && p.kgameshop_game === ((selectedGame as any).apiSlug || selectedGame.id)) as any}
                  onFields={setKgApi}
                  onSelect={(product) => handleSelectPackage(product as unknown as Product)}
                  onChooseAnother={() => {
                    setSelectedGameCategory(null);
                    setNameCheckResult(null);
                    setNameCheckError({});
                  }}
                />
              ) : (
                <>

              {/* Tier chip filter — swipeable with snap + active indicator */}
              {groupedDiamonds.length > 0 && (
                <div className="relative -mx-4 mb-1">
                  <div className="pointer-events-none absolute left-0 top-0 bottom-3 w-6 bg-gradient-to-r from-background to-transparent z-10" />
                  <div className="pointer-events-none absolute right-0 top-0 bottom-3 w-6 bg-gradient-to-l from-background to-transparent z-10" />
                  <div className="flex gap-2 overflow-x-auto no-scrollbar snap-x snap-mandatory scroll-px-4 overscroll-x-contain px-4 pb-3">
                    <button
                      onClick={(e) => {
                        setSelectedDiamondTier(null);
                        e.currentTarget.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
                      }}
                      className={cn(
                        "relative shrink-0 snap-center inline-flex flex-col items-center justify-center h-9 px-4 rounded-full text-xs font-semibold border transition-all duration-200",
                        !selectedDiamondTier
                          ? "bg-primary text-primary-foreground border-primary shadow-glow scale-[1.03]"
                          : "bg-card/60 text-muted-foreground border-border/50 hover:border-primary/40 hover:text-foreground"
                      )}
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <Sparkles className="h-3.5 w-3.5" /> All
                        <span className="ml-0.5 opacity-70">·{gameProducts.length}</span>
                      </span>
                    </button>
                    {groupedDiamonds.map((g) => {
                      const Icon = g.chipIcon;
                      const active = selectedDiamondTier === g.key;
                      return (
                        <button
                          key={g.key}
                          onClick={(e) => {
                            setSelectedDiamondTier(active ? null : g.key);
                            e.currentTarget.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
                          }}
                          className={cn(
                            "relative shrink-0 snap-center inline-flex items-center gap-1.5 h-9 px-4 rounded-full text-xs font-semibold border transition-all duration-200",
                            active
                              ? "text-primary-foreground border-transparent shadow-glow scale-[1.03]"
                              : "bg-card/60 text-foreground/80 border-border/50 hover:border-primary/40"
                          )}
                          style={
                            active && cardStyle === "image"
                              ? { backgroundColor: cardAccent, color: "#3b2a00", borderColor: cardAccent }
                              : active
                              ? undefined
                              : undefined
                          }
                        >
                          <span
                            className={cn(
                              "inline-flex items-center gap-1.5",
                              active && cardStyle !== "image" && "text-primary-foreground"
                            )}
                          >
                            <Icon className="h-3.5 w-3.5" />
                            {g.name.replace(" Packs", "").replace(" Offers", "")}
                            <span className="ml-0.5 opacity-70">·{g.items.length}</span>
                          </span>
                          {active && cardStyle !== "image" && (
                            <span className="absolute inset-0 -z-10 rounded-full bg-primary" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {loading ? (
                <div className="space-y-5" aria-busy="true">
                  <div className="h-11 rounded-xl bg-muted/60 animate-pulse" />
                  <div className="grid grid-cols-2 gap-2.5">
                    {[...Array(6)].map((_, i) => (
                      <div
                        key={i}
                        className={cn(
                          "rounded-2xl border border-border/50 bg-card/60 overflow-hidden animate-pulse",
                          cardStyle === "image" ? "h-56" : "h-28"
                        )}
                      >
                        {cardStyle === "image" && <div className="aspect-square w-full bg-muted/70" />}
                      </div>
                    ))}
                  </div>
                </div>
              ) : gameProducts.length === 0 ? (
                <div className="text-center py-12 px-6 rounded-2xl border border-dashed border-border/60 bg-card/40">
                  <div
                    className="mx-auto mb-3 h-14 w-14 rounded-2xl flex items-center justify-center"
                    style={{ backgroundColor: `${cardAccent}22` }}
                  >
                    <Gift className="h-6 w-6" style={{ color: cardAccent }} />
                  </div>
                  <p className="text-sm font-semibold">No packages yet</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {selectedGame.name} packages will appear here as soon as they are added.
                  </p>
                </div>
              ) : (

                <div className="space-y-5">
                  {visibleGroups.map((group) => (
                    <motion.div
                      key={group.key}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.25 }}
                      className="space-y-2.5"
                    >
                      {/* Category header */}
                      <div className={cn(
                        "relative overflow-hidden rounded-xl border border-border/50 bg-gradient-to-r px-3.5 py-2.5 flex items-center justify-between",
                        group.gradient
                      )}>
                        <div className="flex items-center gap-2">
                          <span className="text-lg leading-none" aria-hidden>{group.emoji}</span>
                          <div>
                            <div className={cn("text-[13px] font-bold tracking-tight", isCoc(selectedGame.id) && "font-coc", group.text)}>{group.name}</div>
                            <div className="text-[10px] text-muted-foreground">
                              {group.items.length} {group.items.length === 1 ? "pack" : "packs"} available
                            </div>
                          </div>
                        </div>
                        <span className={cn(
                          "inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-background/60 backdrop-blur text-[10px] font-bold ring-1",
                          group.ring, group.text
                        )}>
                          <Zap className="h-2.5 w-2.5" /> Instant
                        </span>
                      </div>

                      {/* Packages grid */}
                      <div className={cn("grid", isCoc(selectedGame.id) ? "grid-cols-2 gap-1.5" : "grid-cols-2 gap-2.5")}>
                        {group.items.map((product) => {
                          const active = selectedProduct?.id === product.id && showPurchaseDialog;
                          const hasDiscount = product.original_price && product.original_price > product.price;
                          const discountPct = hasDiscount
                            ? Math.round((1 - product.price / product.original_price!) * 100)
                            : 0;
                          const imageCard =
                            cardStyle === "image" &&
                            !!product.image_url &&
                            !product.image_url.includes("placeholder");

                          if (imageCard) {
                            return (
                              <button
                                key={product.id}
                                onClick={() => handleSelectPackage(product)}
                                className={cn(
                                  "group relative rounded-2xl overflow-hidden border text-left transition-all",
                                  active ? "shadow-lg scale-[0.99]" : "hover:-translate-y-0.5 hover:shadow-xl"
                                )}
                                style={{
                                  background:
                                    "linear-gradient(160deg, hsl(220 30% 12%) 0%, hsl(222 32% 8%) 100%)",
                                  borderColor: active ? cardAccent : `${cardAccent}40`,
                                }}
                              >
                                {product.event_ends_at && (
                                  <EventCountdown
                                    endsAt={product.event_ends_at}
                                    label={product.event_label || "EVENT"}
                                    variant={isCoc(selectedGame.id) ? "corner" : "banner"}
                                    coc={isCoc(selectedGame.id)}
                                  />
                                )}
                                {hasDiscount && showDiscountBadge && (
                                  <span className="font-coc absolute top-6 left-2 z-10 px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[9px] shadow">
                                    {discountPct > 0 ? `-${discountPct}%` : "SALE"}
                                  </span>
                                )}
                                <div className="relative aspect-[4/3] w-full overflow-hidden rounded-t-2xl">
                                  <div
                                    className="absolute inset-0"
                                    style={{
                                      background: `radial-gradient(circle at 50% 35%, ${cardAccent}38, transparent 65%)`,
                                    }}
                                  />
                                  <img
                                    src={product.image_url}
                                    alt={product.name}
                                    loading="lazy"
                                    className="relative h-full w-full object-contain p-2 drop-shadow-[0_6px_14px_rgba(0,0,0,0.55)] transition-transform duration-300 group-hover:scale-105"
                                  />
                                </div>
                                <div className="px-2.5 pb-2.5 pt-1">
                                  <p className="font-coc text-coc-outline text-[12px] leading-tight text-white/95 line-clamp-2 min-h-[34px]">
                                    {product.name}
                                  </p>
                                  {product.points_value > 0 && (
                                    <p className="font-coc text-[10px] text-emerald-400 mt-0.5">
                                      +{product.points_value} pts
                                    </p>
                                  )}
                                  <div className="mt-1.5 flex items-center gap-1">
                                    <span
                                      className="inline-flex items-baseline gap-1 rounded-lg px-1.5 py-0.5 ring-1"
                                      style={{ backgroundColor: `${cardAccent}26`, borderColor: cardAccent, boxShadow: `inset 0 0 0 1px ${cardAccent}66` }}
                                    >
                                      <span className="font-coc text-[13px] tabular-nums" style={{ color: cardAccent }}>
                                        {product.price.toLocaleString()}
                                      </span>
                                      <span className="font-coc text-[9px] text-white/70">{priceSuffix}</span>
                                    </span>
                                    {hasDiscount && (
                                      <span className="font-coc text-[10px] line-through tabular-nums text-white/40">
                                        {product.original_price!.toLocaleString()}
                                      </span>
                                    )}
                                  </div>
                                  <span
                                    className="font-coc mt-1.5 flex h-7 items-center justify-center rounded-xl text-[11px] tracking-wide transition-opacity"
                                    style={{ backgroundColor: cardAccent, color: "#3b2a00", opacity: active ? 1 : 0.92 }}
                                  >
                                    Buy Now
                                  </span>
                                </div>
                              </button>
                            );
                          }


                          return (
                            <button
                              key={product.id}
                              onClick={() => handleSelectPackage(product)}
                              className={cn(
                                "group relative rounded-2xl border p-3 flex flex-col transition-all text-left overflow-hidden",
                                active
                                  ? "bg-primary text-primary-foreground border-primary shadow-lg scale-[0.99]"
                                  : "bg-card border-border/60 hover:border-primary/50 hover:shadow-md hover:-translate-y-0.5"
                              )}
                            >
                              {hasDiscount && showDiscountBadge && !active && (
                                <span className="absolute top-2 right-2 px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[9px] font-bold">
                                  {discountPct > 0 ? `-${discountPct}%` : "SALE"}
                                </span>
                              )}

                              <div className={cn(
                                "h-9 w-9 rounded-xl flex items-center justify-center mb-2 bg-gradient-to-br",
                                active ? "bg-white/20" : group.gradient
                              )}>
                                <Diamond className={cn("h-4 w-4", active ? "text-primary-foreground" : group.text)} />
                              </div>
                              <p className={cn("font-bold text-sm leading-tight", active ? "text-primary-foreground" : "text-foreground")}>
                                {product.name}
                              </p>
                              {product.points_value > 0 && (
                                <p className={cn(
                                  "text-[10px] font-semibold mt-0.5",
                                  active ? "text-primary-foreground/90" : "text-emerald-600 dark:text-emerald-400"
                                )}>
                                  +{product.points_value} pts
                                </p>
                              )}
                              {product.event_ends_at && (
                                <EventCountdown
                                  endsAt={product.event_ends_at}
                                  label={product.event_label || "EVENT"}
                                  className="mt-1 self-start"
                                />
                              )}
                              <div className="mt-2 pt-2 border-t border-current/10 flex items-baseline gap-1.5">
                                <p className={cn(
                                  "text-sm font-bold tabular-nums",
                                  active ? "text-primary-foreground" : "text-primary"
                                )}>
                                  {product.price.toLocaleString()}
                                </p>
                                <span className={cn("text-[10px] font-medium", active ? "text-primary-foreground/80" : "text-muted-foreground")}>
                                  {priceSuffix}
                                </span>

                                {hasDiscount && (
                                  <span className={cn(
                                    "ml-auto text-[10px] line-through tabular-nums",
                                    active ? "text-primary-foreground/60" : "text-muted-foreground/70"
                                  )}>
                                    {product.original_price!.toLocaleString()}
                                  </span>
                                )}
                              </div>
                            </button>
                          );
                        })}
                      </div>

                    </motion.div>
                  ))}
                </div>
              )}
                </>
              )}
            </section>
              </>
            )}
          </TabsContent>

          {digitalProductsEnabled && !selectedDigital && (
          <TabsContent value="digital" className="space-y-4 mt-3">
            <section className="space-y-3">
              <div className="text-center">
                <h2 className="text-base font-display font-bold tracking-tight">Digital Products</h2>
                <p className="text-[11px] text-muted-foreground">Subscriptions, gift cards & app top-ups</p>
              </div>
              {catalogError && <div className="text-center text-sm text-destructive">{catalogError}<Button variant="outline" size="sm" onClick={reloadCatalog}>Retry</Button></div>}
              {catalogLoading && <p className="text-center text-sm text-muted-foreground">Loading digital products…</p>}
              <div className="grid grid-cols-2 gap-3">
                {digitalVpsProducts.map((item) => (
                  <button key={item.id} onClick={() => navigate(`/game?view=shop&g=${encodeURIComponent(item.category_key)}`)}
                    className="rounded-2xl bg-card border border-border/60 p-4 text-left hover:border-primary/40 hover:shadow-lg transition-all">
                    {item.image_url && <img src={item.image_url} alt="" className="h-14 w-14 rounded-xl object-cover bg-muted" />}
                    <p className="text-sm font-bold mt-1 truncate">{item.name}</p>
                    <p className="text-[11px] text-muted-foreground">Tap to browse</p>
                  </button>
                ))}
                {digitalCats.length === 0 ? (
                  <button
                    onClick={() => navigate("/category/Digital%20Products")}
                    className="col-span-2 rounded-2xl bg-card border border-border/60 p-4 text-left hover:border-primary/40 transition-all"
                  >
                    <p className="text-sm font-bold">Browse Catalog</p>
                    <p className="text-[11px] text-muted-foreground">See all digital products</p>
                  </button>
                ) : (
                  digitalCats.map((c) => (
                    <button
                      key={c.id}
                      onClick={() => navigate(`/category/${encodeURIComponent(c.name)}`)}
                      className="rounded-2xl bg-card border border-border/60 p-4 text-left hover:border-primary/40 hover:shadow-lg transition-all"
                    >
                      <span className="text-xl">{c.icon || "🛍️"}</span>
                      <p className="text-sm font-bold mt-1 truncate">{c.name}</p>
                      <p className="text-[11px] text-muted-foreground">Tap to browse</p>
                    </button>
                  ))
                )}
              </div>
            </section>
          </TabsContent>
          )}

          {mobileServicesEnabled && (
          <TabsContent value="mobile" className="space-y-5">
            {/* Sticky category filter bar */}
            <div className="sticky top-0 z-30 -mx-4 px-4 py-2 bg-background/85 backdrop-blur-xl border-b border-border/40">
              <div className="flex gap-2 overflow-x-auto no-scrollbar">
                <button
                  onClick={() => setSelectedMobileService(null)}
                  className={cn(
                    "shrink-0 inline-flex items-center gap-1.5 h-9 px-4 rounded-full text-xs font-semibold border transition-all",
                    !selectedMobileService
                      ? "bg-primary text-primary-foreground border-primary shadow-glow"
                      : "bg-card/60 text-muted-foreground border-border/50 hover:border-primary/40 hover:text-foreground"
                  )}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  All
                </button>
                {MOBILE_CATEGORIES.map((cat) => {
                  const Icon = cat.icon;
                  const active = selectedMobileService === cat.id;
                  return (
                    <button
                      key={cat.id}
                      onClick={() => setSelectedMobileService(active ? null : cat.id)}
                      className={cn(
                        "shrink-0 inline-flex items-center gap-1.5 h-9 px-4 rounded-full text-xs font-semibold border transition-all",
                        active
                          ? "bg-primary text-primary-foreground border-primary shadow-glow"
                          : "bg-card/60 text-muted-foreground border-border/50 hover:border-primary/40 hover:text-foreground"
                      )}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      {cat.name}
                    </button>
                  );
                })}
              </div>

              {/* Operator picker — game-shop style cards */}
              <div className="mt-4 space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-display font-bold tracking-tight">Choose your operator</h3>
                  {selectedOperator && (
                    <button
                      onClick={() => setSelectedOperator(null)}
                      className="text-[11px] font-semibold text-primary"
                    >
                      Show all
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-3">
                  {operators.map((op) => {
                    const active = selectedOperator === op.name;
                    const count = products.filter(
                      (p) => isMobileProduct(p.category) && matchesOperator(p.name, op.name)
                    ).length;
                    return (
                      <button
                        key={op.name}
                        onClick={() => setSelectedOperator(active ? null : op.name)}
                        className={cn(
                          "flex items-center gap-3 rounded-2xl border p-3 text-left transition-all",
                          active
                            ? "bg-primary/10 border-primary shadow-[0_0_0_4px_hsl(var(--primary)/0.08)]"
                            : "bg-card border-border/60 hover:border-primary/40 hover:shadow-lg"
                        )}
                      >
                        <div className="w-12 h-12 rounded-xl overflow-hidden bg-muted shrink-0 flex items-center justify-center">
                          {op.logo_url ? (
                            <img src={op.logo_url} alt={op.name} loading="lazy" className="w-full h-full object-cover" />
                          ) : (
                            <span className="text-sm font-black text-primary">{op.name.slice(0, 2).toUpperCase()}</span>
                          )}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-bold truncate">{op.name}</p>
                          <p className="text-[10px] text-muted-foreground">{count} packages</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Mobile Promo */}
            <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary/15 via-accent/10 to-primary/5 border border-primary/20 p-4">
              <div className="absolute -top-8 -right-8 w-32 h-32 bg-primary/20 rounded-full blur-3xl" />
              <div className="relative flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-primary/20 shadow-glow">
                  <Wifi className="h-5 w-5 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <h2 className="text-base font-display font-bold text-foreground">Mobile Top-up & Data</h2>
                  <p className="text-xs text-muted-foreground truncate">Recharge instantly • Auto delivery</p>
                </div>
                <Badge variant="secondary" className="text-[10px] gap-1">
                  <Zap className="h-3 w-3" /> Fast
                </Badge>
              </div>
            </div>

            {filterLoading ? (
              <div className="grid grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
                {[...Array(6)].map((_, i) => (
                  <div key={i} className="rounded-xl border border-border/40 bg-card/40 overflow-hidden">
                    <div className="aspect-square bg-muted animate-pulse" />
                    <div className="p-3 space-y-2">
                      <div className="h-3 w-3/4 bg-muted animate-pulse rounded" />
                      <div className="h-3 w-1/2 bg-muted animate-pulse rounded" />
                    </div>
                  </div>
                ))}
              </div>
            ) : filteredProducts.length === 0 ? (
              <div className="text-center py-16 animate-fade-in">
                <div className="relative inline-block mb-5">
                  <div className="absolute inset-0 bg-primary/20 rounded-full blur-2xl animate-pulse" />
                  <div className="relative w-20 h-20 rounded-2xl bg-gradient-to-br from-primary/20 to-accent/20 flex items-center justify-center">
                    <Smartphone className="h-10 w-10 text-primary/70" />
                  </div>
                </div>
                <p className="font-display font-semibold text-foreground">
                  {selectedMobileService ? `No ${selectedMobileService} packages` : "No mobile services yet"}
                </p>
                <p className="text-xs text-muted-foreground/80 mt-1 mb-4 max-w-xs mx-auto">
                  {selectedMobileService
                    ? "ဒီ category အတွက် package တွေ မရှိသေးပါ။ တခြား filter တစ်ခု ရွေးကြည့်ပါ။"
                    : "Check back soon for new top-up packages."}
                </p>
                {selectedMobileService && (
                  <Button variant="outline" size="sm" onClick={() => setSelectedMobileService(null)} className="rounded-xl">
                    Show all packages
                  </Button>
                )}
              </div>
            ) : (
              <div key={selectedMobileService || "all"} className="grid grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
                {filteredProducts.map((product, index) => (
                  <Card
                    key={product.id}
                    className={cn(
                      "group relative card-neon overflow-hidden cursor-pointer transition-all duration-300",
                      "hover:shadow-glow hover:-translate-y-0.5 active:scale-[0.98] animate-stagger-in"
                    )}
                    style={{ animationDelay: `${index * 60}ms` }}
                    onClick={() => handleBuyClick(product)}
                  >
                    {getDiscountPercent(product) > 0 && (
                      <div className="absolute top-2 left-2 z-10 px-1.5 py-0.5 rounded-md bg-destructive text-destructive-foreground text-[10px] font-bold shadow-lg">
                        -{getDiscountPercent(product)}%
                      </div>
                    )}
                    <div className="absolute top-2 right-2 z-10 px-1.5 py-0.5 rounded-md bg-background/70 backdrop-blur text-[9px] font-semibold text-foreground border border-border/40">
                      {product.category === "Data Plans" ? "DATA" : product.category === "Voice Plans" ? "VOICE" : "TOP-UP"}
                    </div>
                    <div className="aspect-square bg-gradient-to-br from-muted/60 to-muted/20 overflow-hidden">
                      <img
                        src={product.image_url}
                        alt={product.name}
                        loading="lazy"
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                      />
                    </div>
                    <CardContent className="p-3 space-y-2">
                      <h3 className="font-semibold text-sm line-clamp-2 leading-tight min-h-[2.5rem]">{product.name}</h3>
                      <div className="flex items-end justify-between gap-1">
                        <div className="min-w-0">
                          {product.original_price && product.original_price > product.price && (
                            <p className="text-[10px] text-muted-foreground line-through leading-none">
                              {product.original_price.toLocaleString()} Ks
                            </p>
                          )}
                          <p className="text-primary font-display font-bold text-base text-neon leading-tight truncate">
                            {product.price.toLocaleString()}
                            <span className="text-[10px] font-medium ml-0.5 text-muted-foreground">Ks</span>
                          </p>
                        </div>
                        <Button size="sm" className="btn-neon h-8 w-8 p-0 shrink-0 rounded-lg">
                          <Zap className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>
          )}



          <TabsContent value="orders">
            {orders.length === 0 ? (
              <div className="text-center py-16">
                <div className="relative inline-block mb-6">
                  <div className="absolute inset-0 bg-primary/20 rounded-full blur-2xl animate-pulse" />
                  <History className="relative h-16 w-16 text-muted-foreground" />
                </div>
                <p className="text-muted-foreground font-medium">No orders yet</p>
                <p className="text-sm text-muted-foreground/70 mt-1">Your purchase history will appear here</p>
              </div>
            ) : (
              <div className="space-y-3">
                {orders.map((order) => {
                  const isMLBB = order.products.category === "MLBB Diamonds";
                  const isGame = GAME_CATEGORIES.some(cat => cat.id === order.products.category);
                  const isMobile = MOBILE_CATEGORIES.some(c => c.id === order.products.category);
                  
                  return (
                    <Card key={order.id} className="overflow-hidden">
                      <CardContent className="p-4">
                        <div className="flex gap-4">
                          <img
                            src={order.products.image_url}
                            alt={order.products.name}
                            className="h-20 w-20 rounded-lg object-cover flex-shrink-0"
                          />
                          <div className="flex-1 min-w-0">
                            <div className="flex justify-between items-start gap-2 mb-2">
                              <h3 className="font-semibold text-sm truncate">{order.products.name}</h3>
                              {getStatusBadge(order.status)}
                            </div>
                            <div className="text-xs text-muted-foreground space-y-1">
                              {isGame && order.game_id && (
                                <div className="flex items-center gap-1.5">
                                  <Gamepad2 className="h-3 w-3 text-primary" />
                                  {isMLBB ? (
                                    <span>ID: {order.game_id} • Server: {order.server_id}</span>
                                  ) : isCoc(order.products.category) ? (
                                    <span className="break-all">
                                      {order.server_id === "supercell" ? "Supercell ID" : "Player Tag"}: {order.game_id}
                                    </span>
                                  ) : (
                                    <span>Player ID: {order.game_id}</span>
                                  )}
                                </div>
                              )}
                              {isMobile && order.phone_number && (
                                <div className="flex items-center gap-1.5">
                                  <Smartphone className="h-3 w-3 text-primary" />
                                  <span>
                                    Phone: {order.phone_number}
                                    {order.game_name?.includes("(") && (
                                      <span className="ml-1 text-primary font-medium">
                                        • {order.game_name.match(/\(([^)]+)\)/)?.[1]}
                                      </span>
                                    )}
                                  </span>
                                </div>
                              )}
                              <p className="font-medium text-foreground">{order.price.toLocaleString()} Ks</p>
                              <p>{new Date(order.created_at).toLocaleDateString()}</p>
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>

      {/* Quick Buy Dialog */}
      <Dialog open={showPurchaseDialog} onOpenChange={(o) => { setShowPurchaseDialog(o); if (!o) setDescExpanded(false); }}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Zap className="h-5 w-5 text-primary" />
              Quick Buy
            </DialogTitle>
            <DialogDescription>
              {selectedProduct && isGameProduct(selectedProduct.category)
                ? "Enter your game account details"
                : "Enter your phone number"
              }
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            {selectedProduct && isGameProduct(selectedProduct.category) ? (
              <div className="space-y-4">
                {kgFields && (selectedProduct as any).kg ? kgFields.map((f, i) => renderKgField(f, i, true)) : (<>
                <div className="space-y-2">
                  <div className="flex items-center gap-2 mb-1">
                    <div className="h-5 w-5 rounded-md bg-primary/15 flex items-center justify-center">
                      <svg viewBox="0 0 24 24" className="h-3 w-3 text-primary" fill="none" stroke="currentColor" strokeWidth="2.5"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-3.3 2.7-6 6-6h4c3.3 0 6 2.7 6 6"/></svg>
                    </div>
                    <Label htmlFor="gameId" className="text-xs font-semibold">{idLabel(selectedProduct?.category)} *</Label>
                  </div>
                  {isCoc(selectedProduct?.category) && (
                    <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-muted/50 border border-border/50">
                      {([
                        { key: "tag", label: "Player Tag" },
                        { key: "supercell", label: "Supercell ID" },
                      ] as const).map((opt) => (
                        <button
                          key={opt.key}
                          type="button"
                          onClick={() => { setCocIdType(opt.key); setGameId(""); }}
                          className={cn(
                            "h-9 rounded-lg text-xs font-semibold transition-all",
                            cocIdType === opt.key
                              ? "bg-primary text-primary-foreground shadow"
                              : "text-muted-foreground hover:text-foreground"
                          )}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  )}
                  <div className="relative group/input">
                    <Input
                      id="gameId"
                      placeholder={idPlaceholder(selectedProduct?.category)}
                      value={gameId}
                      onChange={(e) => setGameId(e.target.value)}
                      className="h-12 pl-10 pr-4 rounded-xl bg-background/60 border-border/60 focus-visible:border-primary/50 focus-visible:ring-2 focus-visible:ring-primary/20 transition-all duration-300 text-base font-semibold tracking-wide"
                    />
                    <div className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none">
                      <Gamepad2 className="h-4 w-4 text-muted-foreground group-focus-within/input:text-primary transition-colors duration-300" />
                    </div>
                  </div>
                </div>
                {requiresServerId(selectedProduct.category) && (
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 mb-1">
                      <div className="h-5 w-5 rounded-md bg-accent/15 flex items-center justify-center">
                        <svg viewBox="0 0 24 24" className="h-3 w-3 text-accent" fill="none" stroke="currentColor" strokeWidth="2.5"><rect x="2" y="2" width="20" height="8" rx="2"/><rect x="2" y="14" width="20" height="8" rx="2"/></svg>
                      </div>
                      <Label htmlFor="serverId" className="text-xs font-semibold">Server ID *</Label>
                    </div>
                    <div className="relative group/input">
                      <Input
                        id="serverId"
                        placeholder="1234"
                        value={serverId}
                        onChange={(e) => setServerId(e.target.value)}
                        className="h-12 pl-10 pr-4 rounded-xl bg-background/60 border-border/60 focus-visible:border-accent/50 focus-visible:ring-2 focus-visible:ring-accent/20 transition-all duration-300 text-base font-semibold tracking-wide"
                      />
                      <div className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none">
                        <svg viewBox="0 0 24 24" className="h-4 w-4 text-muted-foreground group-focus-within/input:text-accent transition-colors duration-300" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="3"/><path d="M12 2v4m0 12v4M2 12h4m12 0h4"/></svg>
                      </div>
                    </div>
                  </div>
                )}
                </>)}
              </div>
            ) : (
              <div className="space-y-4">
                <div className="space-y-2">
                  <div className="flex items-center gap-2 mb-1">
                    <div className="h-5 w-5 rounded-md bg-primary/15 flex items-center justify-center">
                      <Smartphone className="h-3 w-3 text-primary" />
                    </div>
                    <Label htmlFor="phoneNumber" className="text-xs font-semibold">Phone Number *</Label>
                  </div>
                  <div className="relative group/input">
                    <Input
                      id="phoneNumber"
                      placeholder="09xxxxxxxxx"
                      value={phoneNumber}
                      onChange={(e) => setPhoneNumber(e.target.value)}
                      className="h-12 pl-10 pr-4 rounded-xl bg-background/60 border-border/60 focus-visible:border-primary/50 focus-visible:ring-2 focus-visible:ring-primary/20 transition-all duration-300 text-base font-semibold tracking-wide"
                    />
                    <div className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none">
                      <Smartphone className="h-4 w-4 text-muted-foreground group-focus-within/input:text-primary transition-colors duration-300" />
                    </div>
                  </div>
                </div>
              </div>
            )}
            
            {selectedProduct && (
              <div className="p-4 bg-muted rounded-xl space-y-2">
                <div className="flex items-center gap-3">
                  {selectedProduct.image_url ? (
                    <img
                      src={selectedProduct.image_url}
                      alt={selectedProduct.name}
                      loading="lazy"
                      className="h-14 w-14 rounded-xl object-contain bg-background/60 border border-border/50 p-1 shrink-0"
                    />
                  ) : (
                    <div className="h-14 w-14 rounded-xl bg-background/60 border border-border/50 flex items-center justify-center shrink-0">
                      <ShoppingBag className="h-6 w-6 text-muted-foreground" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-[10px] uppercase tracking-wider text-muted-foreground">Product</p>
                    <p className={cn("font-semibold text-sm leading-tight", isCoc(selectedProduct.category) && "font-coc")}>
                      {selectedProduct.name}
                    </p>
                  </div>
                </div>
                {selectedProduct.description && (() => {
                  const isLong = selectedProduct.description!.length > 140;
                  return (
                    <div className="pt-2 border-t border-border/50">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-1">
                        Description
                      </p>
                      <p
                        className={cn(
                          "text-xs text-foreground/80 leading-relaxed whitespace-pre-line",
                          !descExpanded && isLong && "line-clamp-3"
                        )}
                      >
                        {selectedProduct.description}
                      </p>
                      {isLong && (
                        <button
                          type="button"
                          onClick={() => setDescExpanded((v) => !v)}
                          className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-primary hover:underline"
                        >
                          {descExpanded ? (
                            <>
                              <ChevronUp className="h-3 w-3" /> Show less
                            </>
                          ) : (
                            <>
                              <ChevronDown className="h-3 w-3" /> Read more
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  );
                })()}
                <div className="flex justify-between text-sm pt-1">
                  <span className="text-muted-foreground">
                    {isGameProduct(selectedProduct.category) ? "Game Points Reward" : "Purchase Coins Reward"}
                  </span>
                  <span className="font-semibold text-amber-500">
                    +{(selectedProduct.points_value ?? 0).toLocaleString()}{" "}
                    {isGameProduct(selectedProduct.category) ? "game pts" : "coins"}
                  </span>
                </div>
                <div className="flex justify-between text-lg font-bold">
                  <span>Total</span>
                  <span className="text-primary">{selectedProduct.price.toLocaleString()} Ks</span>
                </div>
              </div>
            )}
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setShowPurchaseDialog(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleQuickBuy}
              disabled={purchasing}
              className="gap-2"
            >
              <CreditCard className="h-4 w-4" />
              {purchasing ? "Processing..." : "Confirm Purchase"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Order Success Dialog */}
      <Dialog open={showSuccessDialog} onOpenChange={setShowSuccessDialog}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <div className="mx-auto w-16 h-16 rounded-full bg-green-500/15 flex items-center justify-center mb-3">
              <Zap className="h-8 w-8 text-green-500" />
            </div>
            <DialogTitle className="text-center text-xl">သင်၏ ၀ယ်ယူမှု အောင်မြင်ပါသည်</DialogTitle>
            <DialogDescription className="text-center pt-2 text-base">
              ကျေးဇူးပြု၍ ခဏစောင့်ပေးပါခင်ဗျာ။ Order အခြေအနေကို အမြန်သိရှိရန် ကျွန်ုပ်တို့၏ Telegram Group သို့ ဝင်ရောက်ပါ။
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex-col gap-2 sm:flex-col">
            <Button className="w-full" asChild>
              <a href="https://t.me/kaungdigitalstore" target="_blank" rel="noopener noreferrer">
                Telegram Group သို့ ဝင်ရန်
              </a>
            </Button>
            <Button variant="outline" className="w-full" onClick={() => setShowSuccessDialog(false)}>
              OK
            </Button>
          </DialogFooter>
        </DialogContent>

      </Dialog>
    </MobileLayout>
    </AnimatedPage>
  );
};

export default GamePage;

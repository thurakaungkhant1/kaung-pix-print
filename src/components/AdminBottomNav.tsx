import { useNavigate } from "react-router-dom";
import { 
  LayoutDashboard, 
  Users, 
  ShoppingCart, 
  Package, 
  MoreHorizontal,
  Gamepad2
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useGameCatalog } from "@/hooks/useGameCatalog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
  DropdownMenuLabel,
} from "@/components/ui/dropdown-menu";

interface AdminBottomNavProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
  pendingOrders?: number;
  pendingDeposits?: number;
}

const AdminBottomNav = ({ activeTab, onTabChange, pendingOrders = 0, pendingDeposits = 0 }: AdminBottomNavProps) => {
  const navigate = useNavigate();
  const { games: catalogGames } = useGameCatalog(true);

  const gameRoute = (categoryKey: string) => {
    const key = categoryKey.toLowerCase();
    if (key.includes("mlbb") || key.includes("mobile legend")) return "/admin/diamond-packages";
    if (key.includes("pubg")) return "/admin/pubg-uc-packages";
    return `/admin/game-packages/${encodeURIComponent(categoryKey)}`;
  };

  const mainNavItems = [
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { id: "users", label: "Users", icon: Users },
    { id: "orders", label: "Orders", icon: ShoppingCart, badge: pendingOrders },
    { id: "shop", label: "Shop", icon: Package },
    { id: "games", label: "Games", icon: Gamepad2, route: "/admin/game-catalog" },
  ];

  const moreGroups = [
    {
      label: "Finance",
      items: [
        { id: "deposits", label: "Deposits", route: "/admin/deposits", badge: pendingDeposits },
        { id: "point-management", label: "Points" },
        { id: "point-history", label: "Point History" },
      ]
    },
    {
      label: "Content",
      items: [
        { id: "games-catalog", label: "Games (Add Game)", route: "/admin/game-catalog" },
        { id: "kgameshop", label: "KGameShop API", route: "/admin/kgameshop" },
        { id: "resellers", label: "Resellers", route: "/admin/resellers" },
        { id: "mlbb-events", label: "MLBB Events", route: "/admin/mlbb-events" },
        { id: "seasonal-effects", label: "Seasonal Effects", route: "/admin/seasonal-effects" },
        ...catalogGames.map((g) => ({
          id: `game-${g.id}`,
          label: `${g.short_name || g.name} Packages`,
          route: gameRoute(g.category_key),
        })),
        { id: "mlbb-tiers", label: "MLBB Categories", route: "/admin/diamond-tiers" },
        { id: "mobile-services-shop", label: "Mobile", route: "/admin/mobile-services" },
        { id: "digital-products", label: "Digital Products", route: "/admin/digital-products" },
        { id: "categories", label: "Shop Categories", route: "/admin/categories" },
        { id: "photos", label: "Photos" },
        { id: "banners", label: "Promo Banners", route: "/admin/banners" },
        { id: "support", label: "Support Inbox", route: "/admin/support" },
      ]
    },
    {
      label: "Orders",
      items: [
        { id: "diamond-orders", label: "Game Orders" },
        { id: "wallets", label: "Wallet Management", route: "/admin/wallets" },
      ]
    },
    {
      label: "Settings",
      items: [
        { id: "payment-methods", label: "Payment Methods", route: "/admin/payment-methods" },
        { id: "mobile-services", label: "Mobile Services", route: "/admin/mobile-services" },
        { id: "settings", label: "Settings" },
      ]
    },
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-card border-t border-border lg:hidden">
      <div className="flex items-center justify-around h-14 px-2">
        {mainNavItems.map((item) => (
          <button
            key={item.id}
            onClick={() => ((item as any).route ? navigate((item as any).route) : onTabChange(item.id))}
            className={cn(
              "flex flex-col items-center justify-center gap-0.5 px-3 py-1.5 rounded-lg min-w-[56px]",
              "transition-all duration-200",
              activeTab === item.id ? "text-primary" : "text-muted-foreground"
            )}
          >
            <div className="relative">
              <item.icon className="h-4.5 w-4.5" />
              {item.badge && item.badge > 0 && (
                <span className="absolute -top-1 -right-1.5 h-3.5 min-w-3.5 px-1 flex items-center justify-center text-[8px] font-bold rounded-full bg-destructive text-destructive-foreground">
                  {item.badge > 99 ? '99+' : item.badge}
                </span>
              )}
            </div>
            <span className="text-[9px] font-medium">{item.label}</span>
          </button>
        ))}
        
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="flex flex-col items-center justify-center gap-0.5 px-3 py-1.5 rounded-lg min-w-[56px] text-muted-foreground">
              <div className="relative">
                <MoreHorizontal className="h-4.5 w-4.5" />
                {pendingDeposits > 0 && (
                  <span className="absolute -top-1 -right-1.5 h-2.5 w-2.5 rounded-full bg-destructive animate-pulse" />
                )}
              </div>
              <span className="text-[9px] font-medium">More</span>
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent 
            align="end" 
            className="w-52 mb-2 bg-card border border-border z-[60] max-h-80 overflow-y-auto"
            sideOffset={8}
          >
            {moreGroups.map((group, gi) => (
              <div key={group.label}>
                {gi > 0 && <DropdownMenuSeparator />}
                <DropdownMenuLabel className="text-[10px] text-muted-foreground uppercase tracking-wider">
                  {group.label}
                </DropdownMenuLabel>
                {group.items.map((item: any) => (
                  <DropdownMenuItem
                    key={item.id}
                    onClick={() => {
                      if (item.route) navigate(item.route);
                      else onTabChange(item.id);
                    }}
                    className="cursor-pointer text-sm flex items-center justify-between"
                  >
                    <span>{item.label}</span>
                    {item.badge && item.badge > 0 && (
                      <span className="ml-2 h-5 min-w-5 px-1.5 flex items-center justify-center text-[10px] font-bold rounded-full bg-destructive text-destructive-foreground">
                        {item.badge > 99 ? '99+' : item.badge}
                      </span>
                    )}
                  </DropdownMenuItem>
                ))}
              </div>
            ))}
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => navigate("/account")} className="cursor-pointer text-primary text-sm font-medium">
              Back to App
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </nav>
  );
};

export default AdminBottomNav;

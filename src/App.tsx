import DesktopTopNav from "@/components/DesktopTopNav";
import DesktopFooter from "@/components/DesktopFooter";
import { useState, useEffect, lazy, Suspense } from "react";
import { useNetworkStatus } from "@/hooks/useNetworkStatus";
import OfflineGame from "@/components/OfflineGame";
import MlbbEventPopup from "@/components/mlbb/MlbbEventPopup";
import TelegramJoinDialog from "@/components/TelegramJoinDialog";
import SeasonalEffects from "@/components/seasonal/SeasonalEffects";
import ChunkErrorBoundary from "@/components/ChunkErrorBoundary";
import { supabase } from "@/integrations/supabase/client";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { toast as sonnerToast } from "sonner";
import "@/lib/nativeAds";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { LanguageProvider } from "@/contexts/LanguageContext";
import { ThemeProvider } from "@/components/ThemeProvider";
import { MusicProvider } from "@/contexts/MusicContext";
import ProtectedRoute from "@/components/ProtectedRoute";
import PublicRoute from "@/components/PublicRoute";
import MessageNotifier from "@/components/MessageNotifier";
import FriendRequestNotifier from "@/components/FriendRequestNotifier";
import OrderApprovalNotifier from "@/components/OrderApprovalNotifier";
import AdminSupportNotifier from "@/components/AdminSupportNotifier";
import AdminDepositNotifier from "@/components/AdminDepositNotifier";
import PresenceTracker from "@/components/PresenceTracker";
import BanGate from "@/components/BanGate";
import ProtectedAdminRoute from "@/components/ProtectedAdminRoute";
import ProtectedMobileAdminRoute from "@/components/ProtectedMobileAdminRoute";
import LoadingScreen from "@/components/LoadingScreen";


// Lazy load pages for code splitting
const Home = lazy(() => import("./pages/Home"));
const Photo = lazy(() => import("./pages/Photo"));
const Favourite = lazy(() => import("./pages/Favourite"));
const Account = lazy(() => import("./pages/Account"));
const AIChat = lazy(() => import("./pages/AIChat"));
const AIHub = lazy(() => import("./pages/AIHub"));
const AIPhoto = lazy(() => import("./pages/AIPhoto"));
const AIPrompts = lazy(() => import("./pages/AIPrompts"));
const AIGift = lazy(() => import("./pages/AIGift"));
const AIPassport = lazy(() => import("./pages/AIPassport"));
const GiftView = lazy(() => import("./pages/GiftView"));
const ProductDetail = lazy(() => import("./pages/ProductDetail"));
const PhotoDetail = lazy(() => import("./pages/PhotoDetail"));
const CategoryProducts = lazy(() => import("./pages/CategoryProducts"));
const GamePage = lazy(() => import("./pages/GamePage"));
const GamesPortal = lazy(() => import("./pages/GamesPortal"));
const WebArcade = lazy(() => import("./pages/WebArcade"));
const WebArcadePlay = lazy(() => import("./pages/WebArcadePlay"));
const Terms = lazy(() => import("./pages/Terms"));
const Contact = lazy(() => import("./pages/Contact"));
const About = lazy(() => import("./pages/About"));
const Privacy = lazy(() => import("./pages/Privacy"));
const Exchange = lazy(() => import("./pages/Exchange"));
const Cart = lazy(() => import("./pages/Cart"));
const PointHistory = lazy(() => import("./pages/PointHistory"));
const TopEarners = lazy(() => import("./pages/TopEarners"));
const PublicProfile = lazy(() => import("./pages/PublicProfile"));
const Messages = lazy(() => import("./pages/Messages"));
const ChatThread = lazy(() => import("./pages/ChatThread"));
const Login = lazy(() => import("./pages/auth/Login"));
const Signup = lazy(() => import("./pages/auth/Signup"));
const CompleteProfile = lazy(() => import("./pages/auth/CompleteProfile"));
const ForgotPassword = lazy(() => import("./pages/auth/ForgotPassword"));
const ResetPassword = lazy(() => import("./pages/auth/ResetPassword"));
const VerifyEmail = lazy(() => import("./pages/auth/VerifyEmail"));
const OAuthConsent = lazy(() => import("./pages/OAuthConsent"));
const AuthCallback = lazy(() => import("./pages/auth/AuthCallback"));

const NotFound = lazy(() => import("./pages/NotFound"));

// Lazy load admin pages
const AdminDashboard = lazy(() => import("./pages/admin/AdminDashboard"));
const SecurityDashboard = lazy(() => import("./pages/admin/SecurityDashboard"));
const ProductsManage = lazy(() => import("./pages/admin/ProductsManage"));
const ProductNew = lazy(() => import("./pages/admin/ProductNew"));
const SmilePackagesManage = lazy(() => import("./pages/admin/SmilePackagesManage"));

const DiamondPackages = lazy(() => import("./pages/admin/DiamondPackages"));
const GamePackages = lazy(() => import("./pages/admin/GamePackages"));
const GamePackageForm = lazy(() => import("./pages/admin/GamePackageForm"));
const DiamondPackageForm = lazy(() => import("./pages/admin/DiamondPackageForm"));
const PhotosManage = lazy(() => import("./pages/admin/PhotosManage"));
const PhotoNew = lazy(() => import("./pages/admin/PhotoNew"));
const OrdersManage = lazy(() => import("./pages/admin/OrdersManage"));
const UsersManage = lazy(() => import("./pages/admin/UsersManage"));
const WithdrawalSettings = lazy(() => import("./pages/admin/WithdrawalSettings"));
const WithdrawalItemsManage = lazy(() => import("./pages/admin/WithdrawalItemsManage"));
const PremiumUsersManage = lazy(() => import("./pages/admin/PremiumUsersManage"));
const PremiumPlansManage = lazy(() => import("./pages/admin/PremiumPlansManage"));
const PremiumRequestsManage = lazy(() => import("./pages/admin/PremiumRequestsManage"));
const ReportsManage = lazy(() => import("./pages/admin/ReportsManage"));
const CategoriesManage = lazy(() => import("./pages/admin/CategoriesManage"));
const ProductCategoriesManage = lazy(() => import("./pages/admin/ProductCategoriesManage"));

const DepositsManage = lazy(() => import("./pages/admin/DepositsManage"));
const WalletManage = lazy(() => import("./pages/admin/WalletManage"));
const BannersManage = lazy(() => import("./pages/admin/BannersManage"));
const MobileOperatorsManage = lazy(() => import("./pages/admin/MobileOperatorsManage"));
const MobileServicesManage = lazy(() => import("./pages/admin/MobileServicesManage"));
const MobileAdminPanel = lazy(() => import("./pages/admin/MobileAdminPanel"));
const PaymentMethodsManage = lazy(() => import("./pages/admin/PaymentMethodsManage"));
const BackgroundMusicManage = lazy(() => import("./pages/admin/BackgroundMusicManage"));
const AdsManage = lazy(() => import("./pages/admin/AdsManage"));
const PubgUcPackages = lazy(() => import("./pages/admin/PubgUcPackages"));
const PubgUcPackageForm = lazy(() => import("./pages/admin/PubgUcPackageForm"));
const ApiSettings = lazy(() => import("./pages/admin/ApiSettings"));

const GamePointsManage = lazy(() => import("./pages/admin/GamePointsManage"));
const GameCatalogManage = lazy(() => import("./pages/admin/GameCatalogManage"));
const KGameShopManage = lazy(() => import("./pages/admin/KGameShopManage"));
const ResellersManage = lazy(() => import("./pages/admin/ResellersManage"));
const MlbbEventsManage = lazy(() => import("./pages/admin/MlbbEventsManage"));
const SeasonalEffectsManage = lazy(() => import("./pages/admin/SeasonalEffectsManage"));
const MlbbEvents = lazy(() => import("./pages/MlbbEvents"));
const NotificationsManage = lazy(() => import("./pages/admin/NotificationsManage"));
const MiniGamesManage = lazy(() => import("./pages/admin/MiniGamesManage"));
const WalletHistory = lazy(() => import("./pages/WalletHistory"));
const TopUp = lazy(() => import("./pages/TopUp"));
const PremiumUpgrade = lazy(() => import("./pages/PremiumUpgrade"));

const TransactionHistory = lazy(() => import("./pages/TransactionHistory"));
const Support = lazy(() => import("./pages/Support"));
const SupportManage = lazy(() => import("./pages/admin/SupportManage"));
const DiamondTiersManage = lazy(() => import("./pages/admin/DiamondTiersManage"));
const DigitalCategoriesManage = lazy(() => import("./pages/admin/DigitalCategoriesManage"));
const DigitalProductsManage = lazy(() => import("./pages/admin/DigitalProductsManage"));
const DigitalOrdersManage = lazy(() => import("./pages/admin/DigitalOrdersManage"));
const OrderHistory = lazy(() => import("./pages/OrderHistory"));
const OrderDetail = lazy(() => import("./pages/OrderDetail"));
const ChatEarningSettingsManage = lazy(() => import("./pages/admin/ChatEarningSettingsManage"));
const ChatRewardLogs = lazy(() => import("./pages/admin/ChatRewardLogs"));
import InterstitialAd from "@/components/InterstitialAd";

const queryClient = new QueryClient();

const OfflineScoreSync = ({ isOnline }: { isOnline: boolean }) => {
  const { user, loading } = useAuth();

  useEffect(() => {
    if (!isOnline || loading || !user) return;

    const syncOfflineScores = async () => {
      const pending = JSON.parse(localStorage.getItem("kaung_offline_pending_scores") || "[]");
      if (pending.length === 0) return;

      const unsynced = [];
      for (const entry of pending) {
        const { error } = await supabase.functions.invoke("award-points", {
          body: {
            source: "game",
            game_name: "Offline Runner",
            score: entry.score,
            is_win: entry.score >= 100,
          },
        });
        if (error) unsynced.push(entry);
      }

      if (unsynced.length > 0) {
        localStorage.setItem("kaung_offline_pending_scores", JSON.stringify(unsynced));
      } else {
        localStorage.removeItem("kaung_offline_pending_scores");
      }
    };

    void syncOfflineScores();
  }, [isOnline, loading, user]);

  return null;
};

// Suspense fallback component
const PageLoader = () => (
  <div className="min-h-screen flex items-center justify-center bg-background">
    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
  </div>
);

const App = () => {
  const [showLoading, setShowLoading] = useState(true);
  // Kept above Routes: navigation and returning from Telegram do not reset dismissal.
  // A fresh app load creates a new state and shows the invitation again.
  const [telegramDismissed, setTelegramDismissed] = useState(false);
  const isOnline = useNetworkStatus();

  // Global callback invoked by the native Android app when a rewarded ad completes.
  useEffect(() => {
    window.onRewardEarned = (amount: number, type: string) => {
      console.log("Reward Success", amount, type);
      sonnerToast.success("You earned points!");
      window.dispatchEvent(new CustomEvent("reward-earned", { detail: { amount, type } }));
    };
    return () => { delete window.onRewardEarned; };
  }, []);

  if (!isOnline) {
    return <OfflineGame />;
  }

  if (showLoading) {
    return <LoadingScreen onLoadComplete={() => setShowLoading(false)} />;
  }

  return (
    <QueryClientProvider client={queryClient}>
    <ThemeProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <AuthProvider>
            <OfflineScoreSync isOnline={isOnline} />
            <LanguageProvider>
              <MusicProvider>
              <InterstitialAd />
              <MessageNotifier />
              <FriendRequestNotifier />
              <OrderApprovalNotifier />
              <AdminSupportNotifier />
              <AdminDepositNotifier />
              <PresenceTracker />
              <BanGate />
              <DesktopTopNav />
              <MlbbEventPopup paused={!telegramDismissed} />
              <TelegramJoinDialog open={!telegramDismissed} onDismiss={() => setTelegramDismissed(true)} />
              <SeasonalEffects />
              <ChunkErrorBoundary>
              <Suspense fallback={<PageLoader />}>
                <Routes>
                <Route path="/auth/login" element={<Login />} />
                <Route path="/auth/signup" element={<Signup />} />
                <Route path="/auth/forgot-password" element={<ForgotPassword />} />
                <Route path="/auth/reset-password" element={<ResetPassword />} />
                <Route path="/auth/verify-email" element={<VerifyEmail />} />
                <Route path="/auth/complete-profile" element={<ProtectedRoute hideNav><CompleteProfile /></ProtectedRoute>} />
                <Route path="/auth/callback" element={<AuthCallback />} />
                <Route path="/.lovable/oauth/consent" element={<OAuthConsent />} />
                <Route
                  path="/"
                  element={
                    <PublicRoute>
                      <Home />
                    </PublicRoute>
                  }
                />
                <Route
                  path="/photo"
                  element={
                    <ProtectedRoute>
                      <Photo />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/favourite"
                  element={
                    <ProtectedRoute>
                      <Favourite />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/account"
                  element={
                    <ProtectedRoute>
                      <Account />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/ai-chat"
                  element={
                    <ProtectedRoute>
                      <AIChat />
                    </ProtectedRoute>
                  }
                />
                <Route path="/ai" element={<ProtectedRoute><AIHub /></ProtectedRoute>} />
                <Route path="/ai/photo" element={<ProtectedRoute><AIPhoto /></ProtectedRoute>} />
                <Route path="/ai/prompts" element={<ProtectedRoute><AIPrompts /></ProtectedRoute>} />
                <Route path="/ai/gift" element={<ProtectedRoute><AIGift /></ProtectedRoute>} />
                <Route path="/ai/passport" element={<ProtectedRoute><AIPassport /></ProtectedRoute>} />
                <Route path="/g/:slug" element={<GiftView />} />
                <Route path="/product/:id" element={<ProductDetail />} />
                <Route path="/photo/:id" element={<PhotoDetail />} />
                <Route
                  path="/category/:category"
                  element={
                    <PublicRoute>
                      <CategoryProducts />
                    </PublicRoute>
                  }
                />
                <Route
                  path="/game"
                  element={
                    <PublicRoute>
                      <GamePage />
                    </PublicRoute>
                  }
                />
                <Route
                  path="/games"
                  element={
                    <ProtectedRoute>
                      <GamesPortal />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/web-arcade"
                  element={
                    <ProtectedRoute>
                      <WebArcade />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/web-arcade/play/:slug"
                  element={
                    <ProtectedRoute hideNav>
                      <WebArcadePlay />
                    </ProtectedRoute>
                  }
                />
                <Route path="/terms" element={<Terms />} />
                <Route path="/contact" element={<Contact />} />
                <Route path="/about" element={<About />} />
                <Route path="/privacy" element={<Privacy />} />
                <Route
                  path="/admin"
                  element={
                    <ProtectedAdminRoute>
                      <AdminDashboard />
                    </ProtectedAdminRoute>
                  }
                />
                <Route
                  path="/admin/security"
                  element={
                    <ProtectedAdminRoute>
                      <SecurityDashboard />
                    </ProtectedAdminRoute>
                  }
                />
                <Route
                  path="/admin/game-packages/:categoryKey"
                  element={
                    <ProtectedAdminRoute>
                      <GamePackages />
                    </ProtectedAdminRoute>
                  }
                />
                <Route
                  path="/admin/game-packages/:categoryKey/new"
                  element={
                    <ProtectedAdminRoute>
                      <GamePackageForm />
                    </ProtectedAdminRoute>
                  }
                />
                <Route
                  path="/admin/game-packages/:categoryKey/edit/:id"
                  element={
                    <ProtectedAdminRoute>
                      <GamePackageForm />
                    </ProtectedAdminRoute>
                  }
                />
                <Route
                  path="/admin/game-catalog"
                  element={
                    <ProtectedAdminRoute>
                      <GameCatalogManage />
                    </ProtectedAdminRoute>
                  }
                />
                <Route
                  path="/admin/kgameshop"
                  element={
                    <ProtectedAdminRoute>
                      <KGameShopManage />
                    </ProtectedAdminRoute>
                  }
                />
                <Route
                  path="/admin/resellers"
                  element={
                    <ProtectedAdminRoute>
                      <ResellersManage />
                    </ProtectedAdminRoute>
                  }
                />
                <Route
                  path="/admin/mlbb-events"
                  element={
                    <ProtectedAdminRoute>
                      <MlbbEventsManage />
                    </ProtectedAdminRoute>
                  }
                />
                <Route path="/admin/seasonal-effects" element={<ProtectedAdminRoute><SeasonalEffectsManage /></ProtectedAdminRoute>} />
                <Route path="/mlbb-events" element={<PublicRoute><MlbbEvents /></PublicRoute>} />

                <Route
                  path="/admin/notifications"
                  element={
                    <ProtectedAdminRoute>
                      <NotificationsManage />
                    </ProtectedAdminRoute>
                  }
                />
                <Route
                  path="/admin/products"
                  element={
                    <ProtectedAdminRoute>
                      <ProductsManage />
                    </ProtectedAdminRoute>
                  }
                />
                <Route
                  path="/admin/products/new"
                  element={
                    <ProtectedAdminRoute>
                      <ProductNew />
                    </ProtectedAdminRoute>
                  }
                />
                <Route
                  path="/admin/smile-packages"
                  element={
                    <ProtectedAdminRoute>
                      <SmilePackagesManage />
                    </ProtectedAdminRoute>
                  }
                />

                <Route
                  path="/admin/categories"
                  element={
                    <ProtectedAdminRoute>
                      <CategoriesManage />
                    </ProtectedAdminRoute>
                  }
                />
                <Route
                  path="/admin/product-categories"
                  element={
                    <ProtectedAdminRoute>
                      <ProductCategoriesManage />
                    </ProtectedAdminRoute>
                  }
                />
                {/* /admin/physical-categories removed */}
                <Route
                  path="/admin/diamond-packages"
                  element={
                    <ProtectedAdminRoute>
                      <DiamondPackages />
                    </ProtectedAdminRoute>
                  }
                />
                <Route
                  path="/admin/diamond-packages/new"
                  element={
                    <ProtectedAdminRoute>
                      <DiamondPackageForm />
                    </ProtectedAdminRoute>
                  }
                />
                <Route
                  path="/admin/diamond-packages/edit/:id"
                  element={
                    <ProtectedAdminRoute>
                      <DiamondPackageForm />
                    </ProtectedAdminRoute>
                  }
                />
                <Route
                  path="/admin/pubg-uc-packages"
                  element={
                    <ProtectedAdminRoute>
                      <PubgUcPackages />
                    </ProtectedAdminRoute>
                  }
                />
                <Route
                  path="/admin/pubg-uc-packages/new"
                  element={
                    <ProtectedAdminRoute>
                      <PubgUcPackageForm />
                    </ProtectedAdminRoute>
                  }
                />
                <Route
                  path="/admin/pubg-uc-packages/edit/:id"
                  element={
                    <ProtectedAdminRoute>
                      <PubgUcPackageForm />
                    </ProtectedAdminRoute>
                  }
                />
                <Route
                  path="/admin/api-settings"
                  element={
                    <ProtectedAdminRoute>
                      <ApiSettings />
                    </ProtectedAdminRoute>
                  }
                />
                <Route
                  path="/admin/chat-earning"
                  element={
                    <ProtectedAdminRoute>
                      <ChatEarningSettingsManage />
                    </ProtectedAdminRoute>
                  }
                />
                <Route
                  path="/admin/chat-reward-logs"
                  element={
                    <ProtectedAdminRoute>
                      <ChatRewardLogs />
                    </ProtectedAdminRoute>
                  }
                />
                <Route
                  path="/admin/photos"
                  element={
                    <ProtectedAdminRoute>
                      <PhotosManage />
                    </ProtectedAdminRoute>
                  }
                />
                <Route
                  path="/admin/photos/new"
                  element={
                    <ProtectedAdminRoute>
                      <PhotoNew />
                    </ProtectedAdminRoute>
                  }
                />
                <Route
                  path="/admin/orders"
                  element={
                    <ProtectedMobileAdminRoute>
                      <OrdersManage />
                    </ProtectedMobileAdminRoute>
                  }
                />
                <Route
                  path="/admin/users"
                  element={
                    <ProtectedAdminRoute>
                      <UsersManage />
                    </ProtectedAdminRoute>
                  }
                />
                <Route
                  path="/admin/withdrawal-settings"
                  element={
                    <ProtectedAdminRoute>
                      <WithdrawalSettings />
                    </ProtectedAdminRoute>
                  }
                />
                <Route
                  path="/admin/withdrawal-items"
                  element={
                    <ProtectedAdminRoute>
                      <WithdrawalItemsManage />
                    </ProtectedAdminRoute>
                  }
                />
                <Route
                  path="/admin/premium-users"
                  element={
                    <ProtectedAdminRoute>
                      <PremiumUsersManage />
                    </ProtectedAdminRoute>
                  }
                />
                <Route
                  path="/admin/premium-plans"
                  element={
                    <ProtectedAdminRoute>
                      <PremiumPlansManage />
                    </ProtectedAdminRoute>
                  }
                />
                <Route
                  path="/admin/premium-requests"
                  element={
                    <ProtectedAdminRoute>
                      <PremiumRequestsManage />
                    </ProtectedAdminRoute>
                  }
                />
                <Route
                  path="/admin/reports"
                  element={
                    <ProtectedAdminRoute>
                      <ReportsManage />
                    </ProtectedAdminRoute>
                  }
                />
                <Route
                  path="/admin/deposits"
                  element={
                    <ProtectedAdminRoute>
                      <DepositsManage />
                    </ProtectedAdminRoute>
                  }
                />
                <Route
                  path="/admin/wallets"
                  element={
                    <ProtectedAdminRoute>
                      <WalletManage />
                    </ProtectedAdminRoute>
                  }
                />
                <Route
                  path="/admin/banners"
                  element={
                    <ProtectedAdminRoute>
                      <BannersManage />
                    </ProtectedAdminRoute>
                  }
                />
                <Route
                  path="/admin/mobile-operators"
                  element={
                    <ProtectedAdminRoute>
                      <MobileOperatorsManage />
                    </ProtectedAdminRoute>
                  }
                />
                <Route
                  path="/admin/mobile-services"
                  element={
                    <ProtectedAdminRoute>
                      <MobileServicesManage />
                    </ProtectedAdminRoute>
                  }
                />
                <Route
                  path="/admin/mobile-panel"
                  element={
                    <ProtectedRoute hideNav>
                      <MobileAdminPanel />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/mobile-panel/support"
                  element={
                    <ProtectedMobileAdminRoute>
                      <SupportManage />
                    </ProtectedMobileAdminRoute>
                  }
                />


                <Route
                  path="/admin/payment-methods"
                  element={
                    <ProtectedAdminRoute>
                      <PaymentMethodsManage />
                    </ProtectedAdminRoute>
                  }
                />
                <Route
                  path="/admin/background-music"
                  element={
                    <ProtectedAdminRoute>
                      <BackgroundMusicManage />
                    </ProtectedAdminRoute>
                  }
                />
                <Route
                  path="/admin/ads"
                  element={
                    <ProtectedAdminRoute>
                      <AdsManage />
                    </ProtectedAdminRoute>
                  }
                />
                <Route
                  path="/admin/game-points"
                  element={
                    <ProtectedAdminRoute>
                      <GamePointsManage />
                    </ProtectedAdminRoute>
                  }
                />
                <Route
                  path="/admin/mini-games"
                  element={
                    <ProtectedAdminRoute>
                      <MiniGamesManage />
                    </ProtectedAdminRoute>
                  }
                />
                <Route
                  path="/wallet-history"
                  element={
                    <ProtectedRoute>
                      <WalletHistory />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/top-up"
                  element={
                    <ProtectedRoute>
                      <TopUp />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/premium"
                  element={
                    <ProtectedRoute>
                      <PremiumUpgrade />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/exchange"
                  element={
                    <ProtectedRoute>
                      <Exchange />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/cart"
                  element={
                    <ProtectedRoute>
                      <Cart />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/point-history"
                  element={
                    <ProtectedRoute>
                      <PointHistory />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/top-earners"
                  element={
                    <ProtectedRoute>
                      <TopEarners />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/profile/:userId"
                  element={
                    <ProtectedRoute>
                      <PublicProfile />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/transaction-history"
                  element={
                    <ProtectedRoute>
                      <TransactionHistory />
                    </ProtectedRoute>
                  }
                />
                <Route path="/support" element={<ProtectedRoute hideNav><Support /></ProtectedRoute>} />
                <Route path="/messages" element={<ProtectedRoute><Messages /></ProtectedRoute>} />
                <Route path="/messages/:conversationId" element={<ProtectedRoute hideNav><ChatThread /></ProtectedRoute>} />
                <Route path="/admin/support" element={<ProtectedAdminRoute><SupportManage /></ProtectedAdminRoute>} />
                <Route path="/admin/diamond-tiers" element={<ProtectedAdminRoute><DiamondTiersManage /></ProtectedAdminRoute>} />
                <Route path="/admin/digital-categories" element={<ProtectedAdminRoute><DigitalCategoriesManage /></ProtectedAdminRoute>} />
                <Route path="/admin/digital-products" element={<ProtectedAdminRoute><DigitalProductsManage /></ProtectedAdminRoute>} />
                <Route path="/admin/digital-orders" element={<ProtectedAdminRoute><DigitalOrdersManage /></ProtectedAdminRoute>} />
                <Route path="/orders" element={<ProtectedRoute><OrderHistory /></ProtectedRoute>} />
                <Route path="/orders/:id" element={<ProtectedRoute><OrderDetail /></ProtectedRoute>} />
                <Route path="*" element={<NotFound />} />
                </Routes>
              </Suspense>
              </ChunkErrorBoundary>
              <DesktopFooter />
              </MusicProvider>
            </LanguageProvider>
          </AuthProvider>
        </BrowserRouter>
      </TooltipProvider>
    </ThemeProvider>
  </QueryClientProvider>
  );
};

export default App;
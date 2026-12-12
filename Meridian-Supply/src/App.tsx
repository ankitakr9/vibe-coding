import { useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  Boxes,
  ClipboardCheck,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareText,
  PackageSearch,
  Truck,
  X,
} from 'lucide-react';
import { AdminDashboardView } from './components/AdminDashboardView.tsx';
import { AdminFeedbackView } from './components/AdminFeedbackView.tsx';
import { AdminInventoryView } from './components/AdminInventoryView.tsx';
import { AdminOrdersView } from './components/AdminOrdersView.tsx';
import { AuthGate } from './components/AuthGate.tsx';
import { BuyerCatalogView } from './components/BuyerCatalogView.tsx';
import { BuyerOrdersView } from './components/BuyerOrdersView.tsx';
import { auth, signOutUser } from './lib/firebase.ts';
import {
  checkCatalogSeeded,
  checkIsAdmin,
  seedSampleCatalog,
  subscribeFeedback,
  subscribeOrders,
  subscribeProducts,
  syncUserProfile,
} from './services/supplyChainService.ts';
import type { Feedback, Order, Product, UserProfile } from './types/supplyChain.ts';

type ActiveTab =
  | 'overview'
  | 'inventory'
  | 'admin-orders'
  | 'admin-feedback'
  | 'catalog'
  | 'my-orders';

const TAB_BREADCRUMBS: Record<ActiveTab, { section: string; label: string }> = {
  overview: { section: 'Admin', label: 'Operations Overview' },
  inventory: { section: 'Admin', label: 'Inventory Management' },
  'admin-orders': { section: 'Admin', label: 'Order Fulfillment' },
  'admin-feedback': { section: 'Admin', label: 'Quality Feedback' },
  catalog: { section: 'Buyer', label: 'Product Catalog' },
  'my-orders': { section: 'Buyer', label: 'My Orders & Tracking' },
};

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [activeTab, setActiveTab] = useState<ActiveTab>('catalog');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [feedbackList, setFeedbackList] = useState<Feedback[]>([]);
  const [dataLoading, setDataLoading] = useState(true);
  const [catalogSeeded, setCatalogSeeded] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);

  // 1. Auth readiness gate & profile synchronization
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      if (!nextUser) {
        setUser(null);
        setIsAdmin(false);
        setProfile(null);
        setProducts([]);
        setOrders([]);
        setFeedbackList([]);
        setDataLoading(false);
        setAuthReady(true);
        return;
      }

      setUser(nextUser);
      setDataLoading(true);
      setSyncError(null);
      try {
        const adminStatus = await checkIsAdmin(nextUser);
        setIsAdmin(adminStatus);
        setActiveTab(adminStatus ? 'overview' : 'catalog');
        const userProfile = await syncUserProfile(nextUser, adminStatus);
        setProfile(userProfile);
        if (adminStatus) {
          const seeded = await checkCatalogSeeded();
          setCatalogSeeded(seeded);
        }
      } catch (err) {
        setSyncError(err instanceof Error ? err.message : 'Unable to initialize account session.');
      } finally {
        setAuthReady(true);
      }
    });

    return unsubscribe;
  }, []);

  // 2. Live Firestore subscriptions gated strictly on authReady + authenticated uid
  const uid = user?.uid;
  useEffect(() => {
    if (!authReady || !uid) return;

    setDataLoading(true);
    let productsLoaded = false;
    let ordersLoaded = false;

    const markReady = () => {
      if (productsLoaded && ordersLoaded) {
        setDataLoading(false);
      }
    };

    const handleSubError = (err: Error) => {
      setSyncError(err.message);
      setDataLoading(false);
    };

    const unsubProducts = subscribeProducts(
      isAdmin,
      (rows) => {
        setProducts(rows);
        productsLoaded = true;
        markReady();
      },
      handleSubError
    );

    const unsubOrders = subscribeOrders(
      uid,
      isAdmin,
      (rows) => {
        setOrders(rows);
        ordersLoaded = true;
        markReady();
      },
      handleSubError
    );

    const unsubFeedback = subscribeFeedback(
      uid,
      isAdmin,
      (rows) => {
        setFeedbackList(rows);
      },
      handleSubError
    );

    return () => {
      unsubProducts();
      unsubOrders();
      unsubFeedback();
    };
  }, [authReady, uid, isAdmin]);

  const handleSeedCatalog = async () => {
    if (!user || !isAdmin) return;
    setSeeding(true);
    setSyncError(null);
    try {
      await seedSampleCatalog(user.uid);
      setCatalogSeeded(true);
    } catch (err) {
      setSyncError(err instanceof Error ? err.message : 'Failed to load sample catalog.');
    } finally {
      setSeeding(false);
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="text-sm font-medium text-slate-600">Loading Meridian Supply...</div>
      </div>
    );
  }

  if (!user) {
    return <AuthGate />;
  }

  const displayName = profile?.displayName || user.displayName || user.email?.split('@')[0] || 'User';
  const pendingOrdersCount = orders.filter((o) => o.status === 'Pending').length;
  const openFeedbackCount = feedbackList.filter((f) => !f.resolved).length;
  const myActiveOrdersCount = orders.filter(
    (o) => o.buyerId === user.uid && o.status !== 'Delivered' && o.status !== 'Cancelled'
  ).length;
  const crumb = TAB_BREADCRUMBS[activeTab];

  const selectTab = (tab: ActiveTab) => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
  };

  const navContent = (
    <div className="flex flex-col h-full bg-slate-900 text-slate-200 select-none">
      {/* Brand Wordmark */}
      <div className="h-16 px-6 flex items-center justify-between border-b border-slate-800 shrink-0">
        <span className="font-display text-base font-bold tracking-tight text-white whitespace-nowrap">
          Meridian Supply
        </span>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          className="lg:hidden p-1.5 text-slate-400 hover:text-white rounded-md"
          aria-label="Close navigation menu"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Navigation Sections */}
      <nav className="flex-1 px-3 py-5 space-y-6 overflow-y-auto">
        {isAdmin && (
          <div>
            <div className="px-3 mb-2 text-xs font-medium text-slate-400 tracking-wide">
              Admin Module
            </div>
            <div className="space-y-1">
              <button
                type="button"
                onClick={() => selectTab('overview')}
                className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
                  activeTab === 'overview'
                    ? 'bg-slate-800 text-white'
                    : 'text-slate-300 hover:bg-slate-800/60 hover:text-white'
                }`}
              >
                <span className="inline-flex items-center gap-2.5">
                  <LayoutDashboard className="w-4 h-4 shrink-0" />
                  <span>Overview</span>
                </span>
              </button>

              <button
                type="button"
                onClick={() => selectTab('inventory')}
                className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
                  activeTab === 'inventory'
                    ? 'bg-slate-800 text-white'
                    : 'text-slate-300 hover:bg-slate-800/60 hover:text-white'
                }`}
              >
                <span className="inline-flex items-center gap-2.5">
                  <Boxes className="w-4 h-4 shrink-0" />
                  <span>Inventory</span>
                </span>
                <span className="font-mono text-xs text-slate-400 tabular-nums">
                  {products.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => selectTab('admin-orders')}
                className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
                  activeTab === 'admin-orders'
                    ? 'bg-slate-800 text-white'
                    : 'text-slate-300 hover:bg-slate-800/60 hover:text-white'
                }`}
              >
                <span className="inline-flex items-center gap-2.5">
                  <Truck className="w-4 h-4 shrink-0" />
                  <span>Fulfillment</span>
                </span>
                {pendingOrdersCount > 0 && (
                  <span className="font-mono text-xs text-amber-400 tabular-nums">
                    {pendingOrdersCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => selectTab('admin-feedback')}
                className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
                  activeTab === 'admin-feedback'
                    ? 'bg-slate-800 text-white'
                    : 'text-slate-300 hover:bg-slate-800/60 hover:text-white'
                }`}
              >
                <span className="inline-flex items-center gap-2.5">
                  <MessageSquareText className="w-4 h-4 shrink-0" />
                  <span>Quality Feedback</span>
                </span>
                {openFeedbackCount > 0 && (
                  <span className="font-mono text-xs text-amber-400 tabular-nums">
                    {openFeedbackCount}
                  </span>
                )}
              </button>
            </div>
          </div>
        )}

        <div>
          <div className="px-3 mb-2 text-xs font-medium text-slate-400 tracking-wide">
            Buyer Module
          </div>
          <div className="space-y-1">
            <button
              type="button"
              onClick={() => selectTab('catalog')}
              className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
                activeTab === 'catalog'
                  ? 'bg-slate-800 text-white'
                  : 'text-slate-300 hover:bg-slate-800/60 hover:text-white'
              }`}
            >
              <span className="inline-flex items-center gap-2.5">
                <PackageSearch className="w-4 h-4 shrink-0" />
                <span>Product Catalog</span>
              </span>
            </button>

            <button
              type="button"
              onClick={() => selectTab('my-orders')}
              className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
                activeTab === 'my-orders'
                  ? 'bg-slate-800 text-white'
                  : 'text-slate-300 hover:bg-slate-800/60 hover:text-white'
              }`}
            >
              <span className="inline-flex items-center gap-2.5">
                <ClipboardCheck className="w-4 h-4 shrink-0" />
                <span>My Orders</span>
              </span>
              {myActiveOrdersCount > 0 && (
                <span className="font-mono text-xs text-slate-400 tabular-nums">
                  {myActiveOrdersCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </nav>

      {/* Account Footer */}
      <div className="p-4 border-t border-slate-800 space-y-3 shrink-0">
        <div className="px-2">
          <div className="text-sm font-medium text-white truncate">{displayName}</div>
          <div className="text-xs text-slate-400 truncate mt-0.5">{user.email}</div>
          <div className="text-xs text-slate-400 mt-1">
            Role: <span className="text-slate-200 font-medium">{isAdmin ? 'Administrator' : 'Buyer'}</span>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void signOutUser()}
          className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 border-r border-slate-800 sticky top-0 h-screen">
        {navContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-64 max-w-[80vw] h-full shadow-2xl">{navContent}</div>
          <button
            type="button"
            className="flex-1 bg-slate-900/50"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close sidebar overlay"
          />
        </div>
      )}

      {/* Main Workspace */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Contextual Top Bar */}
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 sticky top-0 z-20">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900 rounded-md"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm text-slate-500 truncate">
              <span className="font-medium text-slate-700 hidden sm:inline">Meridian Supply</span>
              <span className="hidden sm:inline" aria-hidden="true">/</span>
              <span>{crumb.section}</span>
              <span aria-hidden="true">/</span>
              <span className="font-semibold text-slate-900 truncate">{crumb.label}</span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {activeTab !== 'catalog' && (
              <button
                type="button"
                onClick={() => selectTab('catalog')}
                className="px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                Check Stock
              </button>
            )}
            <button
              type="button"
              onClick={() => selectTab(activeTab === 'my-orders' ? 'catalog' : 'my-orders')}
              className="px-3.5 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              {activeTab === 'my-orders' ? 'Browse Catalog' : 'Track Orders'}
            </button>
          </div>
        </header>

        {/* Main Content Area */}
        <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {syncError && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-center justify-between gap-4 text-sm text-red-800">
              <span className="break-words">{syncError}</span>
              <button
                type="button"
                onClick={() => setSyncError(null)}
                className="text-red-700 hover:text-red-900 p-1 shrink-0"
                aria-label="Dismiss error"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {activeTab === 'overview' && isAdmin && (
            <AdminDashboardView
              products={products}
              orders={orders}
              feedbackList={feedbackList}
              catalogSeeded={catalogSeeded}
              seeding={seeding}
              onSeedCatalog={handleSeedCatalog}
              onNavigate={(dest) => {
                if (dest === 'inventory') selectTab('inventory');
                else if (dest === 'orders') selectTab('admin-orders');
                else selectTab('admin-feedback');
              }}
            />
          )}

          {activeTab === 'inventory' && isAdmin && (
            <AdminInventoryView
              adminUid={user.uid}
              products={products}
              loading={dataLoading}
              catalogSeeded={catalogSeeded}
              seeding={seeding}
              onSeedCatalog={handleSeedCatalog}
            />
          )}

          {activeTab === 'admin-orders' && isAdmin && (
            <AdminOrdersView orders={orders} loading={dataLoading} />
          )}

          {activeTab === 'admin-feedback' && isAdmin && (
            <AdminFeedbackView feedbackList={feedbackList} loading={dataLoading} />
          )}

          {activeTab === 'catalog' && (
            <BuyerCatalogView
              user={user}
              buyerDisplayName={displayName}
              products={products}
              loading={dataLoading}
              onOrderPlaced={() => {}}
            />
          )}

          {activeTab === 'my-orders' && (
            <BuyerOrdersView
              user={user}
              buyerDisplayName={displayName}
              orders={orders}
              feedbackList={feedbackList}
              loading={dataLoading}
              onBrowseCatalog={() => selectTab('catalog')}
            />
          )}
        </main>
      </div>
    </div>
  );
}

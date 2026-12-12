import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Database,
  Plus,
  RefreshCw,
} from 'lucide-react';
import { adminUpdateOrderStatus, restockProduct } from '../services/supplyChainService.ts';
import {
  formatCurrency,
  getStockAvailability,
  type Feedback,
  type Order,
  type Product,
} from '../types/supplyChain.ts';

interface AdminDashboardViewProps {
  products: Product[];
  orders: Order[];
  feedbackList: Feedback[];
  catalogSeeded: boolean;
  seeding: boolean;
  onSeedCatalog: () => Promise<void>;
  onNavigate: (tab: 'inventory' | 'orders' | 'feedback') => void;
}

export function AdminDashboardView({
  products,
  orders,
  feedbackList,
  catalogSeeded,
  seeding,
  onSeedCatalog,
  onNavigate,
}: AdminDashboardViewProps) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const metrics = useMemo(() => {
    const lowOrOut = products.filter((p) => p.stockQuantity <= p.reorderLevel);
    const pendingOrders = orders.filter((o) => o.status === 'Pending');
    const totalOrderVolume = orders
      .filter((o) => o.status !== 'Cancelled')
      .reduce((acc, o) => acc + o.totalAmount, 0);
    const avgRating =
      feedbackList.length > 0
        ? feedbackList.reduce((sum, f) => sum + f.rating, 0) / feedbackList.length
        : null;
    const openFeedbackCount = feedbackList.filter((f) => !f.resolved).length;

    return {
      totalSkus: products.length,
      lowOrOut,
      pendingOrders,
      totalOrderVolume,
      avgRating,
      openFeedbackCount,
    };
  }, [products, orders, feedbackList]);

  const handleQuickApprove = async (order: Order) => {
    setBusyId(order.id);
    setErrorMsg(null);
    try {
      await adminUpdateOrderStatus(order, 'Approved', order.trackingCode);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to approve order.');
    } finally {
      setBusyId(null);
    }
  };

  const handleQuickRestock = async (product: Product) => {
    setBusyId(product.id);
    setErrorMsg(null);
    try {
      await restockProduct(product.id, product.stockQuantity + 25);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to restock product.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Supply Chain Operations Overview
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Monitor inventory health, clear pending purchase orders, and resolve delivery inspections.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {products.length === 0 && !catalogSeeded && (
            <button
              type="button"
              onClick={onSeedCatalog}
              disabled={seeding}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap"
            >
              <Database className="w-4 h-4" />
              <span>{seeding ? 'Loading Catalog...' : 'Load Sample Catalog'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigate('inventory')}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Manage Inventory</span>
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-lg text-sm text-red-800">
          {errorMsg}
        </div>
      )}

      {/* Single-Elevation 4-Column KPI Strip */}
      <div className="bg-white border border-slate-200 rounded-xl grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
        <div className="p-6">
          <div className="text-xs font-medium text-slate-500">Catalog SKUs</div>
          <div className="mt-2 font-mono text-3xl font-semibold text-slate-900 tabular-nums">
            {metrics.totalSkus}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {products.filter((p) => p.active).length} active for ordering
          </div>
        </div>

        <div className="p-6">
          <div className="text-xs font-medium text-slate-500">Low / Out of Stock</div>
          <div
            className={`mt-2 font-mono text-3xl font-semibold tabular-nums ${
              metrics.lowOrOut.length > 0 ? 'text-amber-700' : 'text-emerald-700'
            }`}
          >
            {metrics.lowOrOut.length}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            At or below reorder threshold
          </div>
        </div>

        <div className="p-6">
          <div className="text-xs font-medium text-slate-500">Pending Approval</div>
          <div className="mt-2 font-mono text-3xl font-semibold text-slate-900 tabular-nums">
            {metrics.pendingOrders.length}
          </div>
          <div className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
            {formatCurrency(metrics.totalOrderVolume)} active volume
          </div>
        </div>

        <div className="p-6">
          <div className="text-xs font-medium text-slate-500">Received Goods Rating</div>
          <div className="mt-2 font-mono text-3xl font-semibold text-slate-900 tabular-nums">
            {metrics.avgRating !== null ? `${metrics.avgRating.toFixed(1)}/5` : '—'}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {metrics.openFeedbackCount} open inspection{metrics.openFeedbackCount === 1 ? '' : 's'}
          </div>
        </div>
      </div>

      {/* Empty Catalog Quick Start */}
      {products.length === 0 && (
        <div className="bg-white border border-slate-200 rounded-xl p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900">
              Initialize your supply chain catalog
            </h2>
            <p className="text-sm text-slate-600 mt-1 max-w-2xl">
              Your Firestore database is ready. Load 6 pre-configured industrial SKUs with studio
              product photography, or create your own products in the Inventory tab.
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            {!catalogSeeded && (
              <button
                type="button"
                onClick={onSeedCatalog}
                disabled={seeding}
                className="px-4 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap"
              >
                {seeding ? 'Seeding Catalog...' : 'Load 6 Sample SKUs'}
              </button>
            )}
            <button
              type="button"
              onClick={() => onNavigate('inventory')}
              className="px-4 py-2.5 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap"
            >
              Add Custom Product
            </button>
          </div>
        </div>
      )}

      {/* Two Balanced Operational Queues */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Pending Orders Queue */}
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                Pending Orders Queue
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Orders awaiting admin authorization before dispatch
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('orders')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:text-blue-800 whitespace-nowrap"
            >
              <span>All Orders</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {metrics.pendingOrders.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              No pending orders require approval right now.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {metrics.pendingOrders.slice(0, 5).map((order) => (
                <div
                  key={order.id}
                  className="px-6 py-4 flex items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <span className="font-mono font-semibold text-slate-900">{order.orderNumber}</span>
                      <span aria-hidden="true">·</span>
                      <span className="truncate">{order.buyerName}</span>
                    </div>
                    <div className="text-sm font-medium text-slate-900 truncate mt-0.5">
                      {order.productName}
                    </div>
                    <div className="text-xs text-slate-500 font-mono tabular-nums mt-0.5">
                      Qty {order.quantity} · {formatCurrency(order.totalAmount)}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={busyId === order.id}
                    onClick={() => handleQuickApprove(order)}
                    className="px-3 py-1.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-50 rounded-md transition-colors whitespace-nowrap shrink-0"
                  >
                    {busyId === order.id ? 'Approving...' : 'Approve'}
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Low Stock Reorder Alerts */}
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                Inventory Reorder Alerts
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                SKUs currently at or below warehouse safety thresholds
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('inventory')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:text-blue-800 whitespace-nowrap"
            >
              <span>Full Inventory</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {metrics.lowOrOut.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              All inventory SKUs are comfortably above reorder levels.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {metrics.lowOrOut.slice(0, 5).map((product) => {
                const avail = getStockAvailability(product);
                return (
                  <div
                    key={product.id}
                    className="px-6 py-4 flex items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-xs">
                        <span className="font-mono font-medium text-slate-700">{product.sku}</span>
                        <span aria-hidden="true" className="text-slate-400">·</span>
                        <span
                          className={`inline-flex items-center gap-1 font-semibold ${
                            avail === 'Out of Stock' ? 'text-red-700' : 'text-amber-700'
                          }`}
                        >
                          <AlertTriangle className="w-3 h-3" />
                          {avail}
                        </span>
                      </div>
                      <div className="text-sm font-medium text-slate-900 truncate mt-0.5">
                        {product.name}
                      </div>
                      <div className="text-xs text-slate-500 font-mono tabular-nums mt-0.5">
                        {product.stockQuantity} in stock / reorder at {product.reorderLevel}
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={busyId === product.id}
                      onClick={() => handleQuickRestock(product)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 disabled:opacity-50 rounded-md transition-colors whitespace-nowrap shrink-0"
                    >
                      <RefreshCw className="w-3 h-3" />
                      <span>{busyId === product.id ? 'Updating...' : 'Restock +25'}</span>
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

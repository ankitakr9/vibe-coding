import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  PackageCheck,
  Search,
  Truck,
  X,
  XCircle,
} from 'lucide-react';
import { adminUpdateOrderStatus } from '../services/supplyChainService.ts';
import {
  formatCurrency,
  formatTimestamp,
  ORDER_STATUSES,
  SCHEMA_LIMITS,
  type Order,
  type OrderStatus,
} from '../types/supplyChain.ts';

interface AdminOrdersViewProps {
  orders: Order[];
  loading: boolean;
}

export function AdminOrdersView({ orders, loading }: AdminOrdersViewProps) {
  const [statusFilter, setStatusFilter] = useState<'All' | OrderStatus>('All');
  const [search, setSearch] = useState('');
  const [managingOrder, setManagingOrder] = useState<Order | null>(null);
  const [nextStatus, setNextStatus] = useState<OrderStatus>('Approved');
  const [trackingCode, setTrackingCode] = useState('');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      if (statusFilter !== 'All' && o.status !== statusFilter) return false;
      if (!q) return true;
      return (
        o.orderNumber.toLowerCase().includes(q) ||
        o.buyerName.toLowerCase().includes(q) ||
        o.buyerEmail.toLowerCase().includes(q) ||
        o.productSku.toLowerCase().includes(q) ||
        o.productName.toLowerCase().includes(q)
      );
    });
  }, [orders, statusFilter, search]);

  const openManageModal = (order: Order, suggestedStatus?: OrderStatus) => {
    setManagingOrder(order);
    setNextStatus(suggestedStatus ?? order.status);
    setTrackingCode(order.trackingCode || '');
    setErrorMsg(null);
  };

  const handleSaveTransition = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!managingOrder) return;
    setSaving(true);
    setErrorMsg(null);
    try {
      await adminUpdateOrderStatus(managingOrder, nextStatus, trackingCode);
      setManagingOrder(null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to update order status.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900">
          Order Fulfillment Console
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Approve buyer requisitions, dispatch shipments with carrier tracking codes, and confirm deliveries.
        </p>
      </div>

      {/* Filters */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row gap-3 lg:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search order #, buyer name, SKU, or product..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
          />
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto">
          {(['All', ...ORDER_STATUSES] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                statusFilter === status
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {/* Orders Ledger Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-3 animate-pulse">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-12 bg-slate-100 rounded" />
            ))}
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="p-12 text-center">
            <h2 className="font-display text-base font-semibold text-slate-900">
              No orders in this queue
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Buyer orders placed from the catalog will appear here for fulfillment processing.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-3 pl-5 pr-3">Order &amp; Date</th>
                  <th className="py-3 px-3">Buyer &amp; Destination</th>
                  <th className="py-3 px-3">Item</th>
                  <th className="py-3 px-3 text-right">Qty / Total</th>
                  <th className="py-3 px-3">Fulfillment</th>
                  <th className="py-3 pl-3 pr-5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredOrders.map((order) => (
                  <tr key={order.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3.5 pl-5 pr-3 whitespace-nowrap">
                      <div className="font-mono font-semibold text-slate-900">{order.orderNumber}</div>
                      <div className="text-xs text-slate-500 tabular-nums">
                        {formatTimestamp(order.createdAt)}
                      </div>
                    </td>
                    <td className="py-3.5 px-3">
                      <div className="font-medium text-slate-900">{order.buyerName}</div>
                      <div className="text-xs text-slate-500 truncate max-w-[220px]">
                        {order.shippingAddress}
                      </div>
                    </td>
                    <td className="py-3.5 px-3">
                      <div className="font-medium text-slate-900 truncate max-w-[210px]">
                        {order.productName}
                      </div>
                      <div className="font-mono text-xs text-slate-500">{order.productSku}</div>
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                      <div className="font-semibold text-slate-900">
                        {formatCurrency(order.totalAmount)}
                      </div>
                      <div className="text-xs text-slate-500">{order.quantity} units</div>
                    </td>
                    <td className="py-3.5 px-3 whitespace-nowrap">
                      <div
                        className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                          order.status === 'Pending'
                            ? 'text-amber-700'
                            : order.status === 'Approved'
                              ? 'text-blue-700'
                              : order.status === 'Shipped'
                                ? 'text-indigo-700'
                                : order.status === 'Delivered'
                                  ? 'text-emerald-700'
                                  : 'text-red-700'
                        }`}
                      >
                        {order.status === 'Pending' && <Clock className="w-3.5 h-3.5" />}
                        {order.status === 'Approved' && <CheckCircle2 className="w-3.5 h-3.5" />}
                        {order.status === 'Shipped' && <Truck className="w-3.5 h-3.5" />}
                        {order.status === 'Delivered' && <PackageCheck className="w-3.5 h-3.5" />}
                        {order.status === 'Cancelled' && <XCircle className="w-3.5 h-3.5" />}
                        <span>{order.status}</span>
                      </div>
                      {order.trackingCode && (
                        <div className="font-mono text-xs text-slate-500 mt-0.5">
                          {order.trackingCode}
                        </div>
                      )}
                    </td>
                    <td className="py-3.5 pl-3 pr-5 text-right whitespace-nowrap">
                      {order.status === 'Pending' ? (
                        <button
                          type="button"
                          onClick={() => openManageModal(order, 'Approved')}
                          className="px-3 py-1.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors"
                        >
                          Process Order
                        </button>
                      ) : order.status === 'Approved' ? (
                        <button
                          type="button"
                          onClick={() => openManageModal(order, 'Shipped')}
                          className="px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-md transition-colors"
                        >
                          Dispatch Shipment
                        </button>
                      ) : order.status === 'Shipped' ? (
                        <button
                          type="button"
                          onClick={() => openManageModal(order, 'Delivered')}
                          className="px-3 py-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-md transition-colors"
                        >
                          Mark Delivered
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => openManageModal(order)}
                          className="px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 rounded-md transition-colors"
                        >
                          Update
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Update Order Fulfillment Modal */}
      {managingOrder && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="manage-order-title"
        >
          <div className="bg-white border border-slate-200 rounded-xl max-w-lg w-full p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200">
              <div>
                <h2 id="manage-order-title" className="font-display text-lg font-bold text-slate-900">
                  Update Fulfillment Status
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  <span className="font-mono">{managingOrder.orderNumber}</span> ·{' '}
                  {managingOrder.quantity} × {managingOrder.productName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setManagingOrder(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-md"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveTransition} className="mt-5 space-y-4">
              <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg text-xs space-y-1 text-slate-700">
                <div>
                  <strong>Buyer:</strong> {managingOrder.buyerName} ({managingOrder.buyerEmail})
                </div>
                <div>
                  <strong>Destination:</strong> {managingOrder.shippingAddress}
                </div>
                {managingOrder.notes && (
                  <div>
                    <strong>Notes:</strong> {managingOrder.notes}
                  </div>
                )}
              </div>

              <div>
                <label htmlFor="order-status-select" className="block text-sm font-medium text-slate-700 mb-1.5">
                  Fulfillment Stage
                </label>
                <select
                  id="order-status-select"
                  value={nextStatus}
                  onChange={(e) => setNextStatus(e.target.value as OrderStatus)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
                >
                  {ORDER_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
                {nextStatus === 'Cancelled' && managingOrder.status !== 'Cancelled' && managingOrder.status !== 'Delivered' && (
                  <p className="mt-1.5 text-xs text-amber-700">
                    Cancelling this order will automatically return {managingOrder.quantity} units to
                    warehouse stock.
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="tracking-code-input" className="block text-sm font-medium text-slate-700 mb-1.5">
                  Carrier Tracking Number
                </label>
                <input
                  id="tracking-code-input"
                  type="text"
                  maxLength={SCHEMA_LIMITS.TRACKING_CODE_MAX}
                  value={trackingCode}
                  onChange={(e) => setTrackingCode(e.target.value)}
                  placeholder="FX-892410384-US"
                  className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
                />
              </div>

              {errorMsg && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-800">
                  {errorMsg}
                </div>
              )}

              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setManagingOrder(null)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap"
                >
                  {saving ? 'Updating...' : 'Save Fulfillment Update'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

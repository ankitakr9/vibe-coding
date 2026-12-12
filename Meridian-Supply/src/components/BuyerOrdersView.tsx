import { useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  CheckCircle2,
  ClipboardList,
  Clock,
  MessageSquarePlus,
  PackageCheck,
  Star,
  Truck,
  X,
  XCircle,
} from 'lucide-react';
import { cancelPendingOrder, submitOrderFeedback } from '../services/supplyChainService.ts';
import {
  FEEDBACK_CONDITIONS,
  formatCurrency,
  formatTimestamp,
  ORDER_STATUSES,
  SCHEMA_LIMITS,
  type Feedback,
  type FeedbackCondition,
  type Order,
  type OrderStatus,
} from '../types/supplyChain.ts';

interface BuyerOrdersViewProps {
  user: User;
  buyerDisplayName: string;
  orders: Order[];
  feedbackList: Feedback[];
  loading: boolean;
  onBrowseCatalog: () => void;
}

const TRACKING_STEPS: OrderStatus[] = ['Pending', 'Approved', 'Shipped', 'Delivered'];

function StatusIndicator({ status }: { status: OrderStatus }) {
  switch (status) {
    case 'Pending':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 whitespace-nowrap">
          <Clock className="w-3.5 h-3.5" />
          Pending
        </span>
      );
    case 'Approved':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 whitespace-nowrap">
          <CheckCircle2 className="w-3.5 h-3.5" />
          Approved
        </span>
      );
    case 'Shipped':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-700 whitespace-nowrap">
          <Truck className="w-3.5 h-3.5" />
          Shipped
        </span>
      );
    case 'Delivered':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 whitespace-nowrap">
          <PackageCheck className="w-3.5 h-3.5" />
          Delivered
        </span>
      );
    case 'Cancelled':
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-700 whitespace-nowrap">
          <XCircle className="w-3.5 h-3.5" />
          Cancelled
        </span>
      );
  }
}

export function BuyerOrdersView({
  user,
  buyerDisplayName,
  orders,
  feedbackList,
  loading,
  onBrowseCatalog,
}: BuyerOrdersViewProps) {
  const [statusFilter, setStatusFilter] = useState<'All' | OrderStatus>('All');
  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const [feedbackOrder, setFeedbackOrder] = useState<Order | null>(null);
  const [rating, setRating] = useState(5);
  const [condition, setCondition] = useState<FeedbackCondition>('Intact');
  const [comment, setComment] = useState('');
  const [submittingFeedback, setSubmittingFeedback] = useState(false);
  const [feedbackError, setFeedbackError] = useState<string | null>(null);

  const myOrders = useMemo(
    () => orders.filter((o) => o.buyerId === user.uid),
    [orders, user.uid]
  );

  const feedbackByOrderId = useMemo(() => {
    const map = new Map<string, Feedback>();
    for (const fb of feedbackList) {
      map.set(fb.orderId, fb);
    }
    return map;
  }, [feedbackList]);

  const filteredOrders = useMemo(() => {
    if (statusFilter === 'All') return myOrders;
    return myOrders.filter((o) => o.status === statusFilter);
  }, [myOrders, statusFilter]);

  const handleCancelOrder = async (order: Order) => {
    setCancellingId(order.id);
    setActionError(null);
    try {
      await cancelPendingOrder(order);
      setConfirmCancelId(null);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Unable to cancel order.');
    } finally {
      setCancellingId(null);
    }
  };

  const openFeedbackModal = (order: Order) => {
    setFeedbackOrder(order);
    setRating(5);
    setCondition('Intact');
    setComment('');
    setFeedbackError(null);
  };

  const handleFeedbackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!feedbackOrder) return;
    setSubmittingFeedback(true);
    setFeedbackError(null);
    try {
      await submitOrderFeedback(user, buyerDisplayName, feedbackOrder, {
        rating,
        condition,
        comment,
      });
      setFeedbackOrder(null);
    } catch (err) {
      setFeedbackError(err instanceof Error ? err.message : 'Unable to submit feedback.');
    } finally {
      setSubmittingFeedback(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            My Orders &amp; Delivery Tracking
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Follow fulfillment milestones, carrier tracking references, and log received-goods inspections.
          </p>
        </div>
        <button
          type="button"
          onClick={onBrowseCatalog}
          className="px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          New Order
        </button>
      </div>

      {/* Status Filter Bar */}
      <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg overflow-x-auto w-fit max-w-full">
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

      {actionError && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-lg text-sm text-red-800">
          {actionError}
        </div>
      )}

      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((i) => (
            <div key={i} className="bg-white border border-slate-200 rounded-xl p-6 animate-pulse space-y-3">
              <div className="h-5 bg-slate-200 rounded w-1/3" />
              <div className="h-4 bg-slate-100 rounded w-2/3" />
            </div>
          ))}
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
          <ClipboardList className="w-8 h-8 text-slate-400 mx-auto mb-3" />
          <h2 className="font-display text-base font-semibold text-slate-900">
            {myOrders.length === 0 ? 'No orders placed yet' : `No ${statusFilter} orders`}
          </h2>
          <p className="text-sm text-slate-600 mt-1 max-w-md mx-auto">
            {myOrders.length === 0
              ? 'Check live product availability in the catalog to submit your first procurement order.'
              : 'Select another status filter above to view your remaining shipments.'}
          </p>
          {myOrders.length === 0 && (
            <button
              type="button"
              onClick={onBrowseCatalog}
              className="mt-4 px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors"
            >
              Browse Catalog
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {filteredOrders.map((order) => {
            const existingFeedback = feedbackByOrderId.get(order.id);
            const activeStepIdx = TRACKING_STEPS.indexOf(order.status);

            return (
              <section
                key={order.id}
                className="bg-white border border-slate-200 rounded-xl p-6 space-y-5"
              >
                {/* Header Row */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-100">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="font-mono font-semibold text-slate-900">{order.orderNumber}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono">{order.productSku}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{formatTimestamp(order.createdAt)}</span>
                    </div>
                    <h2 className="font-display text-base font-semibold text-slate-900 mt-1">
                      {order.productName}
                    </h2>
                  </div>

                  <div className="flex items-center gap-6">
                    <div className="text-right">
                      <div className="text-xs text-slate-500">
                        <span className="font-mono tabular-nums">{order.quantity}</span> ×{' '}
                        <span className="font-mono tabular-nums">{formatCurrency(order.unitPrice)}</span>
                      </div>
                      <div className="font-mono text-base font-semibold text-slate-900 tabular-nums">
                        {formatCurrency(order.totalAmount)}
                      </div>
                    </div>
                    <StatusIndicator status={order.status} />
                  </div>
                </div>

                {/* Fulfillment Timeline */}
                {order.status !== 'Cancelled' ? (
                  <div className="grid grid-cols-4 gap-2">
                    {TRACKING_STEPS.map((step, idx) => {
                      const reached = activeStepIdx >= idx;
                      const current = activeStepIdx === idx;
                      return (
                        <div key={step} className="space-y-1.5">
                          <div
                            className={`h-1.5 rounded-full transition-colors ${
                              reached ? 'bg-blue-700' : 'bg-slate-200'
                            }`}
                          />
                          <div
                            className={`text-xs ${
                              current
                                ? 'font-semibold text-slate-900'
                                : reached
                                  ? 'font-medium text-slate-700'
                                  : 'text-slate-400'
                            }`}
                          >
                            {step}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="text-xs text-red-700 font-medium">
                    Order cancelled — reserved inventory units were returned to available warehouse stock.
                  </div>
                )}

                {/* Shipping & Tracking Metadata */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm pt-1">
                  <div>
                    <div className="text-xs text-slate-500">Destination</div>
                    <div className="text-slate-800 mt-0.5">{order.shippingAddress}</div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500">Carrier Tracking</div>
                    <div className="font-mono text-slate-800 mt-0.5">
                      {order.trackingCode || 'Assigned upon shipment'}
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500">Receiving Notes</div>
                    <div className="text-slate-700 mt-0.5">{order.notes || 'Standard dock receiving'}</div>
                  </div>
                </div>

                {/* Submitted Feedback Preview */}
                {existingFeedback && (
                  <div className="pt-4 border-t border-slate-100 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2 text-slate-700">
                        <span className="font-semibold text-slate-900">Received Goods Inspection</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono font-semibold text-amber-700 tabular-nums">
                          {existingFeedback.rating}/5 Stars
                        </span>
                        <span aria-hidden="true">·</span>
                        <span
                          className={`font-semibold ${
                            existingFeedback.condition === 'Intact'
                              ? 'text-emerald-700'
                              : existingFeedback.condition === 'Minor Packaging Wear'
                                ? 'text-amber-700'
                                : 'text-red-700'
                          }`}
                        >
                          {existingFeedback.condition}
                        </span>
                      </div>
                      <span className="text-slate-500">
                        {existingFeedback.resolved ? 'Reviewed by Admin' : 'Pending Admin Review'}
                      </span>
                    </div>
                    <p className="text-sm text-slate-700">{existingFeedback.comment}</p>
                    {existingFeedback.adminResponse && (
                      <div className="mt-2 p-3 bg-slate-50 border border-slate-200 rounded-lg text-sm">
                        <div className="text-xs font-semibold text-slate-700 mb-0.5">
                          Operations Response
                        </div>
                        <p className="text-slate-700">{existingFeedback.adminResponse}</p>
                      </div>
                    )}
                  </div>
                )}

                {/* Order Actions */}
                {(order.status === 'Pending' ||
                  (order.status === 'Delivered' && !order.feedbackSubmitted)) && (
                  <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-end gap-3">
                    {order.status === 'Pending' &&
                      (confirmCancelId === order.id ? (
                        <div className="flex items-center gap-2 text-xs">
                          <span className="text-slate-600">Cancel order and restore stock?</span>
                          <button
                            type="button"
                            onClick={() => setConfirmCancelId(null)}
                            className="px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-100 rounded-md"
                          >
                            Keep Order
                          </button>
                          <button
                            type="button"
                            disabled={cancellingId === order.id}
                            onClick={() => handleCancelOrder(order)}
                            className="px-3 py-1.5 font-medium text-white bg-red-700 hover:bg-red-800 disabled:opacity-50 rounded-md whitespace-nowrap"
                          >
                            {cancellingId === order.id ? 'Cancelling...' : 'Confirm Cancel'}
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmCancelId(order.id)}
                          className="px-3.5 py-2 text-xs font-medium text-red-700 hover:bg-red-50 border border-red-200 rounded-lg transition-colors whitespace-nowrap"
                        >
                          Cancel Order
                        </button>
                      ))}

                    {order.status === 'Delivered' && !order.feedbackSubmitted && (
                      <button
                        type="button"
                        onClick={() => openFeedbackModal(order)}
                        className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap"
                      >
                        <MessageSquarePlus className="w-3.5 h-3.5" />
                        Submit Received-Goods Feedback
                      </button>
                    )}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}

      {/* Feedback Submission Modal */}
      {feedbackOrder && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="feedback-modal-title"
        >
          <div className="bg-white border border-slate-200 rounded-xl max-w-lg w-full p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200">
              <div>
                <h2 id="feedback-modal-title" className="font-display text-lg font-bold text-slate-900">
                  Received-Goods Inspection Feedback
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  <span className="font-mono">{feedbackOrder.orderNumber}</span> · {feedbackOrder.productName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setFeedbackOrder(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-md"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleFeedbackSubmit} className="mt-5 space-y-5">
              <div>
                <span className="block text-sm font-medium text-slate-700 mb-2">
                  Overall Quality &amp; Delivery Rating
                </span>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((value) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setRating(value)}
                      className={`inline-flex items-center gap-1 px-3 py-2 text-sm font-mono font-medium rounded-lg border transition-colors ${
                        rating >= value
                          ? 'bg-amber-50 border-amber-300 text-amber-800'
                          : 'bg-white border-slate-200 text-slate-400 hover:border-slate-300'
                      }`}
                    >
                      <Star
                        className={`w-4 h-4 ${rating >= value ? 'fill-amber-500 text-amber-500' : ''}`}
                      />
                      <span>{value}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="goods-condition" className="block text-sm font-medium text-slate-700 mb-1.5">
                  Condition Upon Arrival
                </label>
                <select
                  id="goods-condition"
                  value={condition}
                  onChange={(e) => setCondition(e.target.value as FeedbackCondition)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
                >
                  {FEEDBACK_CONDITIONS.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="feedback-comment" className="block text-sm font-medium text-slate-700 mb-1.5">
                  Inspection Notes
                </label>
                <textarea
                  id="feedback-comment"
                  rows={4}
                  required
                  minLength={SCHEMA_LIMITS.COMMENT_MIN}
                  maxLength={SCHEMA_LIMITS.COMMENT_MAX}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Verify quantity count, seal integrity, specification compliance, and packaging state..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 resize-none"
                />
              </div>

              {feedbackError && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-800">
                  {feedbackError}
                </div>
              )}

              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setFeedbackOrder(null)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingFeedback}
                  className="px-5 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap"
                >
                  {submittingFeedback ? 'Recording...' : 'Submit Feedback'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

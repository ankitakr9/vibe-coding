import { useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  AlertCircle,
  CheckCircle2,
  Package,
  Search,
  ShoppingCart,
  X,
  XCircle,
} from 'lucide-react';
import { placeOrder } from '../services/supplyChainService.ts';
import {
  formatCurrency,
  getStockAvailability,
  PRODUCT_CATEGORIES,
  SCHEMA_LIMITS,
  type Product,
  type ProductCategory,
  type StockAvailability,
} from '../types/supplyChain.ts';
import { ProductThumb } from './ProductThumb.tsx';

interface BuyerCatalogViewProps {
  user: User;
  buyerDisplayName: string;
  products: Product[];
  loading: boolean;
  onOrderPlaced: () => void;
}

export function BuyerCatalogView({
  user,
  buyerDisplayName,
  products,
  loading,
  onOrderPlaced,
}: BuyerCatalogViewProps) {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'All' | ProductCategory>('All');
  const [availabilityFilter, setAvailabilityFilter] = useState<'All' | StockAvailability>('All');

  const [orderingProduct, setOrderingProduct] = useState<Product | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [shippingAddress, setShippingAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [successBanner, setSuccessBanner] = useState<string | null>(null);

  const activeProducts = useMemo(() => products.filter((p) => p.active), [products]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return activeProducts.filter((p) => {
      if (selectedCategory !== 'All' && p.category !== selectedCategory) return false;
      const status = getStockAvailability(p);
      if (availabilityFilter !== 'All' && status !== availabilityFilter) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.supplier.toLowerCase().includes(q) ||
        p.warehouseLocation.toLowerCase().includes(q)
      );
    });
  }, [activeProducts, search, selectedCategory, availabilityFilter]);

  const openOrderModal = (product: Product) => {
    setOrderingProduct(product);
    setQuantity(1);
    setFormError(null);
  };

  const handleConfirmOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orderingProduct) return;
    setSubmitting(true);
    setFormError(null);
    try {
      await placeOrder(user, buyerDisplayName, {
        productId: orderingProduct.id,
        quantity,
        shippingAddress,
        notes,
      });
      setSuccessBanner(
        `Order placed for ${quantity} × ${orderingProduct.name}. Stock availability has been updated.`
      );
      setOrderingProduct(null);
      setNotes('');
      onOrderPlaced();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to place order.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Summary */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Product Catalog &amp; Availability
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Inspect live warehouse stock levels and submit procurement orders directly.
          </p>
        </div>
        <div className="flex items-center gap-4 text-sm text-slate-600 tabular-nums">
          <span>
            <strong className="font-mono text-slate-900">{activeProducts.length}</strong> Active SKUs
          </span>
          <span aria-hidden="true">·</span>
          <span>
            <strong className="font-mono text-emerald-700">
              {activeProducts.filter((p) => p.stockQuantity > 0).length}
            </strong>{' '}
            Available to Order
          </span>
        </div>
      </div>

      {successBanner && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-lg flex items-center justify-between gap-4 text-sm text-emerald-900">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
            <span>{successBanner}</span>
          </div>
          <button
            type="button"
            onClick={() => setSuccessBanner(null)}
            className="text-emerald-700 hover:text-emerald-900 p-1"
            aria-label="Dismiss notification"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Filter Toolbar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
        <div className="flex flex-col lg:flex-row gap-3 lg:items-center justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by SKU, product name, supplier, or aisle..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
            />
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto">
            {(['All', 'In Stock', 'Low Stock', 'Out of Stock'] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setAvailabilityFilter(status)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  availabilityFilter === status
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {status}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pt-2 border-t border-slate-100">
          {(['All', ...PRODUCT_CATEGORIES] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                selectedCategory === cat
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Catalog Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="bg-white border border-slate-200 rounded-xl p-5 animate-pulse space-y-4">
              <div className="aspect-[4/3] bg-slate-200 rounded-lg" />
              <div className="h-5 bg-slate-200 rounded w-3/4" />
              <div className="h-4 bg-slate-100 rounded w-1/2" />
              <div className="h-9 bg-slate-200 rounded" />
            </div>
          ))}
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
          <Package className="w-8 h-8 text-slate-400 mx-auto mb-3" />
          <h2 className="font-display text-base font-semibold text-slate-900">
            No matching inventory items
          </h2>
          <p className="text-sm text-slate-600 mt-1 max-w-md mx-auto">
            {activeProducts.length === 0
              ? 'No active products have been added to the catalog yet. An administrator can add items or load the sample catalog.'
              : 'Try adjusting your search keywords, category, or stock availability filter.'}
          </p>
          {(search || selectedCategory !== 'All' || availabilityFilter !== 'All') && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setSelectedCategory('All');
                setAvailabilityFilter('All');
              }}
              className="mt-4 px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
            >
              Reset Filters
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {filteredProducts.map((product) => {
            const availability = getStockAvailability(product);
            const canOrder = product.stockQuantity > 0;

            return (
              <article
                key={product.id}
                className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between transition-colors hover:border-slate-300"
              >
                <div>
                  <ProductThumb
                    imageUrl={product.imageUrl}
                    name={product.name}
                    sku={product.sku}
                    category={product.category}
                  />

                  <div className="mt-4">
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <span className="font-mono font-medium text-slate-700">{product.sku}</span>
                      <span aria-hidden="true">·</span>
                      <span>{product.category}</span>
                    </div>

                    <h2 className="mt-1.5 font-display text-base font-semibold text-slate-900 leading-snug">
                      {product.name}
                    </h2>

                    <p className="mt-1.5 text-sm text-slate-600 line-clamp-2 leading-relaxed">
                      {product.description || 'Industrial supply component ready for dispatch.'}
                    </p>
                  </div>
                </div>

                <div className="mt-5 pt-4 border-t border-slate-100 space-y-4">
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <div className="text-slate-500">Supplier</div>
                      <div className="font-medium text-slate-800 truncate mt-0.5">{product.supplier}</div>
                    </div>
                    <div>
                      <div className="text-slate-500">Warehouse Bin</div>
                      <div className="font-mono font-medium text-slate-800 truncate mt-0.5">
                        {product.warehouseLocation}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-end justify-between gap-4">
                    <div>
                      <div className="text-xs text-slate-500">Unit Price</div>
                      <div className="font-mono text-lg font-semibold text-slate-900 tabular-nums">
                        {formatCurrency(product.unitPrice)}
                      </div>
                    </div>

                    <div className="text-right">
                      <div
                        className={`inline-flex items-center gap-1 text-xs font-semibold ${
                          availability === 'In Stock'
                            ? 'text-emerald-700'
                            : availability === 'Low Stock'
                              ? 'text-amber-700'
                              : 'text-red-700'
                        }`}
                      >
                        {availability === 'In Stock' && <CheckCircle2 className="w-3.5 h-3.5" />}
                        {availability === 'Low Stock' && <AlertCircle className="w-3.5 h-3.5" />}
                        {availability === 'Out of Stock' && <XCircle className="w-3.5 h-3.5" />}
                        <span>{availability}</span>
                      </div>
                      <div className="font-mono text-xs text-slate-500 tabular-nums mt-0.5">
                        {product.stockQuantity} units available
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={!canOrder}
                    onClick={() => openOrderModal(product)}
                    className={`w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
                      canOrder
                        ? 'bg-blue-700 hover:bg-blue-800 text-white'
                        : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                    }`}
                  >
                    <ShoppingCart className="w-4 h-4" />
                    <span>{canOrder ? 'Place Order' : 'Out of Stock'}</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Place Order Modal */}
      {orderingProduct && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="place-order-title"
        >
          <div className="bg-white border border-slate-200 rounded-xl max-w-lg w-full p-6 shadow-xl">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200">
              <div>
                <h2 id="place-order-title" className="font-display text-lg font-bold text-slate-900">
                  Place Procurement Order
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  <span className="font-mono">{orderingProduct.sku}</span> · {orderingProduct.name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOrderingProduct(null)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-md"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleConfirmOrder} className="mt-5 space-y-4">
              <div className="flex items-center justify-between p-3.5 bg-slate-50 border border-slate-200 rounded-lg text-sm">
                <div>
                  <div className="text-xs text-slate-500">Available Inventory</div>
                  <div className="font-mono font-semibold text-slate-900 tabular-nums">
                    {orderingProduct.stockQuantity} units in {orderingProduct.warehouseLocation}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xs text-slate-500">Unit Price</div>
                  <div className="font-mono font-semibold text-slate-900 tabular-nums">
                    {formatCurrency(orderingProduct.unitPrice)}
                  </div>
                </div>
              </div>

              <div>
                <label htmlFor="order-qty" className="block text-sm font-medium text-slate-700 mb-1.5">
                  Order Quantity
                </label>
                <div className="flex items-center gap-3">
                  <input
                    id="order-qty"
                    type="number"
                    min={1}
                    max={Math.min(orderingProduct.stockQuantity, SCHEMA_LIMITS.MAX_ORDER_QTY)}
                    required
                    value={quantity}
                    onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value || '1', 10)))}
                    className="w-32 px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
                  />
                  <div className="text-sm text-slate-600">
                    Line Total:{' '}
                    <span className="font-mono font-semibold text-slate-900 tabular-nums">
                      {formatCurrency(orderingProduct.unitPrice * quantity)}
                    </span>
                  </div>
                </div>
              </div>

              <div>
                <label htmlFor="shipping-addr" className="block text-sm font-medium text-slate-700 mb-1.5">
                  Shipping Destination Address
                </label>
                <input
                  id="shipping-addr"
                  type="text"
                  required
                  minLength={SCHEMA_LIMITS.SHIPPING_ADDRESS_MIN}
                  maxLength={SCHEMA_LIMITS.SHIPPING_ADDRESS_MAX}
                  value={shippingAddress}
                  onChange={(e) => setShippingAddress(e.target.value)}
                  placeholder="Plant 4 Receiving Dock, 1400 Industrial Pkwy, Detroit MI"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
                />
              </div>

              <div>
                <label htmlFor="order-notes" className="block text-sm font-medium text-slate-700 mb-1.5">
                  Receiving Instructions (Optional)
                </label>
                <textarea
                  id="order-notes"
                  rows={2}
                  maxLength={SCHEMA_LIMITS.NOTES_MAX}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Pallet requirements, PO reference, or dock hours..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 resize-none"
                />
              </div>

              {formError && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-800">
                  {formError}
                </div>
              )}

              <div className="pt-2 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setOrderingProduct(null)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting || quantity > orderingProduct.stockQuantity}
                  className="px-5 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap"
                >
                  {submitting ? 'Submitting...' : 'Confirm Order'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

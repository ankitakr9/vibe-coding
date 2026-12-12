import { useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Database,
  Edit3,
  Plus,
  Search,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import {
  createProduct,
  deleteProduct,
  restockProduct,
  updateProduct,
  type ProductInput,
} from '../services/supplyChainService.ts';
import {
  formatCurrency,
  getStockAvailability,
  PRODUCT_CATEGORIES,
  SCHEMA_LIMITS,
  type Product,
  type ProductCategory,
} from '../types/supplyChain.ts';
import { ProductThumb } from './ProductThumb.tsx';

interface AdminInventoryViewProps {
  adminUid: string;
  products: Product[];
  loading: boolean;
  catalogSeeded: boolean;
  seeding: boolean;
  onSeedCatalog: () => Promise<void>;
}

const IMAGE_PRESETS = [
  { label: 'No photo (Technical SKU card)', value: '' },
  {
    label: 'Hydraulic Control Valve',
    value: '/src/assets/images/product_hydraulic_valve_1796890059204.jpg',
  },
  {
    label: 'Brushless Servo Motor',
    value: '/src/assets/images/product_servo_motor_1796890058339.jpg',
  },
  {
    label: 'DIN-Rail PLC Controller',
    value: '/src/assets/images/product_plc_controller_1796890058707.jpg',
  },
  {
    label: 'Thermal & Pressure Sensor',
    value: '/src/assets/images/product_thermal_sensor_1796890059996.jpg',
  },
];

const EMPTY_FORM: ProductInput = {
  sku: '',
  name: '',
  category: 'Hydraulics',
  supplier: '',
  warehouseLocation: '',
  description: '',
  unitPrice: 0,
  stockQuantity: 0,
  reorderLevel: 10,
  imageUrl: '',
  active: true,
};

export function AdminInventoryView({
  adminUid,
  products,
  loading,
  catalogSeeded,
  seeding,
  onSeedCatalog,
}: AdminInventoryViewProps) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'All' | ProductCategory>('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [form, setForm] = useState<ProductInput>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (categoryFilter !== 'All' && p.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        p.sku.toLowerCase().includes(q) ||
        p.name.toLowerCase().includes(q) ||
        p.supplier.toLowerCase().includes(q) ||
        p.warehouseLocation.toLowerCase().includes(q)
      );
    });
  }, [products, search, categoryFilter]);

  const openCreateModal = () => {
    setEditingProduct(null);
    setForm(EMPTY_FORM);
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (product: Product) => {
    setEditingProduct(product);
    setForm({
      sku: product.sku,
      name: product.name,
      category: product.category,
      supplier: product.supplier,
      warehouseLocation: product.warehouseLocation,
      description: product.description,
      unitPrice: product.unitPrice,
      stockQuantity: product.stockQuantity,
      reorderLevel: product.reorderLevel,
      imageUrl: product.imageUrl,
      active: product.active,
    });
    setFormError(null);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFormError(null);
    try {
      if (editingProduct) {
        await updateProduct(editingProduct.id, form);
      } else {
        await createProduct(adminUid, form);
      }
      setModalOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save product.');
    } finally {
      setSaving(false);
    }
  };

  const handleQuickAddStock = async (product: Product, delta: number) => {
    setBusyId(product.id);
    try {
      await restockProduct(product.id, product.stockQuantity + delta);
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (productId: string) => {
    setBusyId(productId);
    try {
      await deleteProduct(productId);
      setConfirmDeleteId(null);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Inventory &amp; Product Management
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Add SKUs, adjust warehouse stock levels, manage reorder thresholds, and control catalog visibility.
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          {products.length === 0 && !catalogSeeded && (
            <button
              type="button"
              onClick={onSeedCatalog}
              disabled={seeding}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
            >
              <Database className="w-4 h-4" />
              <span>{seeding ? 'Loading...' : 'Load Sample Catalog'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Add Product</span>
          </button>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row gap-3 lg:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search SKU, name, supplier, or warehouse bin..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:bg-white focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto">
          {(['All', ...PRODUCT_CATEGORIES] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                categoryFilter === cat
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* High-Density Inventory Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-3 animate-pulse">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-11 bg-slate-100 rounded" />
            ))}
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="p-12 text-center">
            <h2 className="font-display text-base font-semibold text-slate-900">
              No inventory records found
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              {products.length === 0
                ? 'Add your first product or load the 6-item industrial sample catalog.'
                : 'No items match your active search or category filter.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-3 pl-5 pr-3">Product &amp; SKU</th>
                  <th className="py-3 px-3">Supplier / Bin</th>
                  <th className="py-3 px-3 text-right">Unit Price</th>
                  <th className="py-3 px-3 text-right">Stock / Reorder</th>
                  <th className="py-3 px-3">Availability</th>
                  <th className="py-3 pl-3 pr-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredProducts.map((product) => {
                  const avail = getStockAvailability(product);
                  return (
                    <tr key={product.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3 pl-5 pr-3">
                        <div className="flex items-center gap-3 min-w-[220px]">
                          <ProductThumb
                            imageUrl={product.imageUrl}
                            name={product.name}
                            sku={product.sku}
                            category={product.category}
                            size="sm"
                          />
                          <div className="min-w-0">
                            <div className="font-medium text-slate-900 truncate max-w-[260px]">
                              {product.name}
                            </div>
                            <div className="text-xs text-slate-500 flex items-center gap-1.5">
                              <span className="font-mono">{product.sku}</span>
                              <span aria-hidden="true">·</span>
                              <span>{product.category}</span>
                              {!product.active && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="text-slate-400">Inactive</span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <div className="text-slate-800 truncate max-w-[180px]">{product.supplier}</div>
                        <div className="font-mono text-xs text-slate-500">{product.warehouseLocation}</div>
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-900 whitespace-nowrap">
                        {formatCurrency(product.unitPrice)}
                      </td>
                      <td className="py-3 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                        <div className="font-semibold text-slate-900">{product.stockQuantity}</div>
                        <div className="text-xs text-slate-500">min {product.reorderLevel}</div>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1 text-xs font-semibold ${
                            avail === 'In Stock'
                              ? 'text-emerald-700'
                              : avail === 'Low Stock'
                                ? 'text-amber-700'
                                : 'text-red-700'
                          }`}
                        >
                          {avail === 'In Stock' && <CheckCircle2 className="w-3.5 h-3.5" />}
                          {avail === 'Low Stock' && <AlertCircle className="w-3.5 h-3.5" />}
                          {avail === 'Out of Stock' && <XCircle className="w-3.5 h-3.5" />}
                          {avail}
                        </span>
                      </td>
                      <td className="py-3 pl-3 pr-5 text-right whitespace-nowrap">
                        {confirmDeleteId === product.id ? (
                          <div className="inline-flex items-center gap-2 text-xs">
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2.5 py-1 text-slate-600 hover:bg-slate-100 rounded"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              disabled={busyId === product.id}
                              onClick={() => handleDelete(product.id)}
                              className="px-2.5 py-1 font-semibold text-white bg-red-700 hover:bg-red-800 rounded"
                            >
                              Confirm Delete
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={busyId === product.id}
                              onClick={() => handleQuickAddStock(product, 10)}
                              className="px-2.5 py-1 text-xs font-mono font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded transition-colors"
                              title="Add 10 units to stock"
                            >
                              +10
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditModal(product)}
                              className="p-1.5 text-slate-500 hover:text-blue-700 hover:bg-blue-50 rounded transition-colors"
                              aria-label={`Edit ${product.name}`}
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(product.id)}
                              className="p-1.5 text-slate-500 hover:text-red-700 hover:bg-red-50 rounded transition-colors"
                              aria-label={`Delete ${product.name}`}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Product Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="product-modal-title"
        >
          <div className="bg-white border border-slate-200 rounded-xl max-w-2xl w-full p-6 shadow-xl my-8">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200">
              <h2 id="product-modal-title" className="font-display text-lg font-bold text-slate-900">
                {editingProduct ? 'Edit Product Record' : 'Add New Catalog Product'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-md"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="mt-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="prod-sku" className="block text-sm font-medium text-slate-700 mb-1">
                    SKU Code
                  </label>
                  <input
                    id="prod-sku"
                    type="text"
                    required
                    minLength={SCHEMA_LIMITS.SKU_MIN}
                    maxLength={SCHEMA_LIMITS.SKU_MAX}
                    value={form.sku}
                    onChange={(e) => setForm({ ...form, sku: e.target.value.toUpperCase() })}
                    placeholder="HV-CM24-SS"
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
                  />
                </div>

                <div>
                  <label htmlFor="prod-cat" className="block text-sm font-medium text-slate-700 mb-1">
                    Category
                  </label>
                  <select
                    id="prod-cat"
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value as ProductCategory })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
                  >
                    {PRODUCT_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="prod-name" className="block text-sm font-medium text-slate-700 mb-1">
                  Product Name
                </label>
                <input
                  id="prod-name"
                  type="text"
                  required
                  minLength={SCHEMA_LIMITS.NAME_MIN}
                  maxLength={SCHEMA_LIMITS.NAME_MAX}
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="350-Bar CNC Hydraulic Manifold Valve"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="prod-supplier" className="block text-sm font-medium text-slate-700 mb-1">
                    Primary Supplier
                  </label>
                  <input
                    id="prod-supplier"
                    type="text"
                    required
                    minLength={SCHEMA_LIMITS.SUPPLIER_MIN}
                    maxLength={SCHEMA_LIMITS.SUPPLIER_MAX}
                    value={form.supplier}
                    onChange={(e) => setForm({ ...form, supplier: e.target.value })}
                    placeholder="Bauer Fluid Systems GmbH"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
                  />
                </div>

                <div>
                  <label htmlFor="prod-loc" className="block text-sm font-medium text-slate-700 mb-1">
                    Warehouse Bin / Location
                  </label>
                  <input
                    id="prod-loc"
                    type="text"
                    required
                    minLength={SCHEMA_LIMITS.WAREHOUSE_MIN}
                    maxLength={SCHEMA_LIMITS.WAREHOUSE_MAX}
                    value={form.warehouseLocation}
                    onChange={(e) => setForm({ ...form, warehouseLocation: e.target.value })}
                    placeholder="WH-A / Aisle 03-B"
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="prod-price" className="block text-sm font-medium text-slate-700 mb-1">
                    Unit Price (USD)
                  </label>
                  <input
                    id="prod-price"
                    type="number"
                    step="0.01"
                    min={0}
                    max={SCHEMA_LIMITS.MAX_PRICE}
                    required
                    value={form.unitPrice}
                    onChange={(e) => setForm({ ...form, unitPrice: parseFloat(e.target.value || '0') })}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
                  />
                </div>

                <div>
                  <label htmlFor="prod-stock" className="block text-sm font-medium text-slate-700 mb-1">
                    Stock Quantity
                  </label>
                  <input
                    id="prod-stock"
                    type="number"
                    min={0}
                    max={SCHEMA_LIMITS.MAX_STOCK}
                    required
                    value={form.stockQuantity}
                    onChange={(e) => setForm({ ...form, stockQuantity: parseInt(e.target.value || '0', 10) })}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
                  />
                </div>

                <div>
                  <label htmlFor="prod-reorder" className="block text-sm font-medium text-slate-700 mb-1">
                    Reorder Level
                  </label>
                  <input
                    id="prod-reorder"
                    type="number"
                    min={0}
                    max={SCHEMA_LIMITS.MAX_REORDER}
                    required
                    value={form.reorderLevel}
                    onChange={(e) => setForm({ ...form, reorderLevel: parseInt(e.target.value || '0', 10) })}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
                <div>
                  <label htmlFor="prod-img" className="block text-sm font-medium text-slate-700 mb-1">
                    Catalog Photography Asset
                  </label>
                  <select
                    id="prod-img"
                    value={form.imageUrl}
                    onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15"
                  >
                    {IMAGE_PRESETS.map((preset) => (
                      <option key={preset.label} value={preset.value}>
                        {preset.label}
                      </option>
                    ))}
                  </select>
                </div>

                <label className="flex items-center gap-2.5 py-2 cursor-pointer select-none text-sm text-slate-700">
                  <input
                    type="checkbox"
                    checked={form.active}
                    onChange={(e) => setForm({ ...form, active: e.target.checked })}
                    className="w-4 h-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600"
                  />
                  <span>Active and visible in Buyer Catalog</span>
                </label>
              </div>

              <div>
                <label htmlFor="prod-desc" className="block text-sm font-medium text-slate-700 mb-1">
                  Technical Specification
                </label>
                <textarea
                  id="prod-desc"
                  rows={3}
                  maxLength={SCHEMA_LIMITS.DESCRIPTION_MAX}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Material grade, operating tolerances, certifications, or packaging notes..."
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
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap"
                >
                  {saving ? 'Saving...' : editingProduct ? 'Save Changes' : 'Create Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

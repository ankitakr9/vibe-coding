import type { Timestamp } from 'firebase/firestore';

export type UserRole = 'user' | 'admin';

export const PRODUCT_CATEGORIES = [
  'Hydraulics',
  'Motion & Drives',
  'Automation',
  'Sensors',
  'Fasteners & Hardware',
  'Safety & PPE',
] as const;

export type ProductCategory = (typeof PRODUCT_CATEGORIES)[number];

export const ORDER_STATUSES = [
  'Pending',
  'Approved',
  'Shipped',
  'Delivered',
  'Cancelled',
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const FEEDBACK_CONDITIONS = [
  'Intact',
  'Minor Packaging Wear',
  'Damaged',
  'Short Shipment',
] as const;

export type FeedbackCondition = (typeof FEEDBACK_CONDITIONS)[number];

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  department: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  category: ProductCategory;
  supplier: string;
  warehouseLocation: string;
  description: string;
  unitPrice: number;
  stockQuantity: number;
  reorderLevel: number;
  imageUrl: string;
  active: boolean;
  lastOrderId: string;
  createdBy: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface Order {
  id: string;
  orderNumber: string;
  buyerId: string;
  buyerName: string;
  buyerEmail: string;
  productId: string;
  productSku: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  totalAmount: number;
  shippingAddress: string;
  notes: string;
  status: OrderStatus;
  trackingCode: string;
  feedbackSubmitted: boolean;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface Feedback {
  id: string;
  orderId: string;
  orderNumber: string;
  productId: string;
  productName: string;
  buyerId: string;
  buyerName: string;
  rating: number;
  condition: FeedbackCondition;
  comment: string;
  adminResponse: string;
  resolved: boolean;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

/**
 * Validation constants synchronized verbatim with firebase-blueprint.json & firestore.rules
 */
export const SCHEMA_LIMITS = {
  ID_REGEX: /^[a-zA-Z0-9_-]+$/,
  SKU_REGEX: /^[A-Z0-9-]+$/,
  ORDER_NUMBER_REGEX: /^ORD-[A-Z0-9-]+$/,
  SKU_MIN: 2,
  SKU_MAX: 40,
  NAME_MIN: 2,
  NAME_MAX: 120,
  SUPPLIER_MIN: 2,
  SUPPLIER_MAX: 100,
  WAREHOUSE_MIN: 2,
  WAREHOUSE_MAX: 60,
  DESCRIPTION_MAX: 600,
  IMAGE_URL_MAX: 300,
  SHIPPING_ADDRESS_MIN: 5,
  SHIPPING_ADDRESS_MAX: 300,
  NOTES_MAX: 400,
  TRACKING_CODE_MAX: 80,
  COMMENT_MIN: 3,
  COMMENT_MAX: 800,
  ADMIN_RESPONSE_MAX: 500,
  DISPLAY_NAME_MIN: 1,
  DISPLAY_NAME_MAX: 120,
  DEPARTMENT_MAX: 80,
  MAX_PRICE: 1000000,
  MAX_STOCK: 1000000,
  MAX_REORDER: 100000,
  MAX_ORDER_QTY: 10000,
} as const;

export const BOOTSTRAPPED_ADMIN_EMAIL = 'ak95349135@gmail.com';

export type StockAvailability = 'In Stock' | 'Low Stock' | 'Out of Stock';

export function getStockAvailability(product: Pick<Product, 'stockQuantity' | 'reorderLevel'>): StockAvailability {
  if (product.stockQuantity <= 0) return 'Out of Stock';
  if (product.stockQuantity <= product.reorderLevel) return 'Low Stock';
  return 'In Stock';
}

export function formatCurrency(value: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

export function formatTimestamp(ts: Timestamp | null | undefined): string {
  if (!ts) return 'Pending sync';
  try {
    const date = ts.toDate();
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  } catch {
    return '—';
  }
}

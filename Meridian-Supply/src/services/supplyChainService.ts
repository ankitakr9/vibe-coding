import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Timestamp,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase.ts';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  SCHEMA_LIMITS,
  type Feedback,
  type FeedbackCondition,
  type Order,
  type OrderStatus,
  type Product,
  type ProductCategory,
  type UserProfile,
} from '../types/supplyChain.ts';

function toMillis(ts: Timestamp | null | undefined): number {
  return ts ? ts.toMillis() : Date.now();
}

function generateId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

function generateOrderNumber(): string {
  const num = Math.floor(100000 + Math.random() * 900000);
  return `ORD-${num}`;
}

export async function checkIsAdmin(user: User): Promise<boolean> {
  if (!user.emailVerified) return false;
  if (user.email === BOOTSTRAPPED_ADMIN_EMAIL) return true;
  const path = `admins/${user.uid}`;
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    return snap.exists();
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function syncUserProfile(user: User, isAdmin: boolean): Promise<UserProfile> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  try {
    const existing = await getDoc(ref);
    const safeDisplayName = (user.displayName || user.email?.split('@')[0] || 'Supply User')
      .trim()
      .slice(0, SCHEMA_LIMITS.DISPLAY_NAME_MAX);
    const safeEmail = (user.email || '').trim().slice(0, 200);

    if (!existing.exists()) {
      const payload = {
        uid: user.uid,
        email: safeEmail,
        displayName: safeDisplayName,
        role: isAdmin ? 'admin' : 'user',
        department: isAdmin ? 'Supply Operations' : 'Procurement',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      await setDoc(ref, payload);
      return {
        ...payload,
        role: isAdmin ? 'admin' : 'user',
        createdAt: null,
        updatedAt: null,
      };
    }

    const data = existing.data() as UserProfile;
    if (isAdmin && data.role !== 'admin') {
      await updateDoc(ref, {
        role: 'admin',
        updatedAt: serverTimestamp(),
      });
      return { ...data, role: 'admin' };
    }
    return data;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateUserDepartment(uid: string, displayName: string, department: string): Promise<void> {
  const path = `users/${uid}`;
  const cleanName = displayName.trim().slice(0, SCHEMA_LIMITS.DISPLAY_NAME_MAX);
  const cleanDept = department.trim().slice(0, SCHEMA_LIMITS.DEPARTMENT_MAX);
  if (cleanName.length < SCHEMA_LIMITS.DISPLAY_NAME_MIN) {
    throw new Error('Display name is required.');
  }
  try {
    await updateDoc(doc(db, 'users', uid), {
      displayName: cleanName,
      department: cleanDept,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeProducts(
  isAdmin: boolean,
  onData: (products: Product[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = 'products';
  const q = isAdmin
    ? query(collection(db, path), limit(100))
    : query(collection(db, path), where('active', '==', true), limit(100));

  return onSnapshot(
    q,
    (snap) => {
      const items: Product[] = snap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<Product, 'id'>) }))
        .sort((a, b) => a.name.localeCompare(b.name));
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped as Error);
      }
    }
  );
}

export function subscribeOrders(
  uid: string,
  isAdmin: boolean,
  onData: (orders: Order[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = 'orders';
  const q = isAdmin
    ? query(collection(db, path), limit(100))
    : query(collection(db, path), where('buyerId', '==', uid), limit(100));

  return onSnapshot(
    q,
    (snap) => {
      const items: Order[] = snap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<Order, 'id'>) }))
        .sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped as Error);
      }
    }
  );
}

export function subscribeFeedback(
  uid: string,
  isAdmin: boolean,
  onData: (items: Feedback[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = 'feedback';
  const q = isAdmin
    ? query(collection(db, path), limit(100))
    : query(collection(db, path), where('buyerId', '==', uid), limit(100));

  return onSnapshot(
    q,
    (snap) => {
      const items: Feedback[] = snap.docs
        .map((d) => ({ id: d.id, ...(d.data() as Omit<Feedback, 'id'>) }))
        .sort((a, b) => toMillis(b.createdAt) - toMillis(a.createdAt));
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped as Error);
      }
    }
  );
}

export interface ProductInput {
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
}

function sanitizeProductInput(input: ProductInput): ProductInput {
  const sku = input.sku.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, SCHEMA_LIMITS.SKU_MAX);
  const name = input.name.trim().slice(0, SCHEMA_LIMITS.NAME_MAX);
  const supplier = input.supplier.trim().slice(0, SCHEMA_LIMITS.SUPPLIER_MAX);
  const warehouseLocation = input.warehouseLocation.trim().slice(0, SCHEMA_LIMITS.WAREHOUSE_MAX);
  const description = input.description.trim().slice(0, SCHEMA_LIMITS.DESCRIPTION_MAX);
  const imageUrl = input.imageUrl.trim().slice(0, SCHEMA_LIMITS.IMAGE_URL_MAX);
  const unitPrice = Math.min(SCHEMA_LIMITS.MAX_PRICE, Math.max(0, Math.round(Number(input.unitPrice) * 100) / 100));
  const stockQuantity = Math.min(SCHEMA_LIMITS.MAX_STOCK, Math.max(0, Math.floor(Number(input.stockQuantity))));
  const reorderLevel = Math.min(SCHEMA_LIMITS.MAX_REORDER, Math.max(0, Math.floor(Number(input.reorderLevel))));

  if (sku.length < SCHEMA_LIMITS.SKU_MIN || !SCHEMA_LIMITS.SKU_REGEX.test(sku)) {
    throw new Error('SKU must be 2-40 characters using uppercase letters, numbers, and hyphens.');
  }
  if (name.length < SCHEMA_LIMITS.NAME_MIN) {
    throw new Error('Product name must be at least 2 characters.');
  }
  if (supplier.length < SCHEMA_LIMITS.SUPPLIER_MIN) {
    throw new Error('Supplier name must be at least 2 characters.');
  }
  if (warehouseLocation.length < SCHEMA_LIMITS.WAREHOUSE_MIN) {
    throw new Error('Warehouse location must be at least 2 characters.');
  }

  return {
    sku,
    name,
    category: input.category,
    supplier,
    warehouseLocation,
    description,
    unitPrice,
    stockQuantity,
    reorderLevel,
    imageUrl,
    active: Boolean(input.active),
  };
}

export async function createProduct(adminUid: string, rawInput: ProductInput): Promise<string> {
  const clean = sanitizeProductInput(rawInput);
  const productId = generateId('prod');
  const path = `products/${productId}`;
  try {
    await setDoc(doc(db, 'products', productId), {
      ...clean,
      lastOrderId: '',
      createdBy: adminUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return productId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateProduct(productId: string, rawInput: ProductInput): Promise<void> {
  const clean = sanitizeProductInput(rawInput);
  const path = `products/${productId}`;
  try {
    await updateDoc(doc(db, 'products', productId), {
      ...clean,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function restockProduct(productId: string, newQuantity: number): Promise<void> {
  const qty = Math.min(SCHEMA_LIMITS.MAX_STOCK, Math.max(0, Math.floor(newQuantity)));
  const path = `products/${productId}`;
  try {
    await updateDoc(doc(db, 'products', productId), {
      stockQuantity: qty,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteProduct(productId: string): Promise<void> {
  const path = `products/${productId}`;
  try {
    await deleteDoc(doc(db, 'products', productId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function checkCatalogSeeded(): Promise<boolean> {
  const path = 'meta/seedState';
  try {
    const snap = await getDoc(doc(db, 'meta', 'seedState'));
    return snap.exists() && snap.data()?.seeded === true;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function seedSampleCatalog(adminUid: string): Promise<void> {
  const seedRef = doc(db, 'meta', 'seedState');
  try {
    const existingSeed = await getDoc(seedRef);
    if (existingSeed.exists() && existingSeed.data()?.seeded === true) {
      return;
    }

    const batch = writeBatch(db);
    const sampleProducts: (ProductInput & { id: string })[] = [
      {
        id: 'prod_hv_cm24',
        sku: 'HV-CM24-SS',
        name: '350-Bar CNC Hydraulic Manifold Valve',
        category: 'Hydraulics',
        supplier: 'Bauer Fluid Systems GmbH',
        warehouseLocation: 'WH-A / Aisle 03-B',
        description:
          'AISI 316L stainless steel 6-port hydraulic distribution block rated for 350 bar continuous industrial pressure.',
        unitPrice: 485.0,
        stockQuantity: 42,
        reorderLevel: 12,
        imageUrl: '/src/assets/images/product_hydraulic_valve_1796890059204.jpg',
        active: true,
      },
      {
        id: 'prod_bds_408',
        sku: 'MD-BDS408-24V',
        name: 'Brushless Industrial Servo Motor 150W',
        category: 'Motion & Drives',
        supplier: 'Axim Dynamics Corp',
        warehouseLocation: 'WH-A / Aisle 07-C',
        description:
          'IP65 sealed 24V DC brushless servo actuator with anodized aluminum housing and keyed steel drive shaft.',
        unitPrice: 320.5,
        stockQuantity: 18,
        reorderLevel: 15,
        imageUrl: '/src/assets/images/product_servo_motor_1796890058339.jpg',
        active: true,
      },
      {
        id: 'prod_plc_24rce',
        sku: 'AU-PLC24-RCE',
        name: 'DIN-Rail Programmable Logic Controller',
        category: 'Automation',
        supplier: 'Nordic Control Instruments',
        warehouseLocation: 'WH-B / Rack 02-A',
        description:
          '8-input / 4-relay output industrial PLC with integrated Ethernet interface and live diagnostic LCD display.',
        unitPrice: 265.0,
        stockQuantity: 9,
        reorderLevel: 10,
        imageUrl: '/src/assets/images/product_plc_controller_1796890058707.jpg',
        active: true,
      },
      {
        id: 'prod_ir_pt1000',
        sku: 'SN-IRPT-1000',
        name: 'Infrared Thermal & Pressure Probe',
        category: 'Sensors',
        supplier: 'Kestrel Precision Metrology',
        warehouseLocation: 'WH-B / Bay 04-D',
        description:
          'IP67 stainless dual-channel thermal/pressure transducer (0-10 bar, 0-500C) with shielded braided cable.',
        unitPrice: 178.75,
        stockQuantity: 64,
        reorderLevel: 20,
        imageUrl: '/src/assets/images/product_thermal_sensor_1796890059996.jpg',
        active: true,
      },
      {
        id: 'prod_hex_m12',
        sku: 'FH-M12-109-BOX',
        name: 'Grade 10.9 Flanged Hex Bolt Kit (250 pcs)',
        category: 'Fasteners & Hardware',
        supplier: 'Apex Fastener Logistics',
        warehouseLocation: 'WH-C / Bin 14-F',
        description:
          'Zinc-flake corrosion-resistant M12x45 structural flange bolts certified to DIN 6921 for heavy assembly lines.',
        unitPrice: 64.0,
        stockQuantity: 115,
        reorderLevel: 25,
        imageUrl: '',
        active: true,
      },
      {
        id: 'prod_ppe_arc',
        sku: 'SP-ARC-V2-KIT',
        name: 'Class 2 Arc-Flash Face Shield & Helmet',
        category: 'Safety & PPE',
        supplier: 'Vanguard Industrial Safety',
        warehouseLocation: 'WH-C / Zone 01-A',
        description:
          'Anti-fog polycarbonate arc-rated visor assembly meeting NFPA 70E PPE Category 2 electrical safety standards.',
        unitPrice: 142.0,
        stockQuantity: 0,
        reorderLevel: 8,
        imageUrl: '',
        active: true,
      },
    ];

    for (const item of sampleProducts) {
      const { id, ...fields } = item;
      batch.set(doc(db, 'products', id), {
        ...fields,
        lastOrderId: '',
        createdBy: adminUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    batch.set(seedRef, {
      seeded: true,
      seededBy: adminUid,
      seededAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'products');
  }
}

export interface PlaceOrderInput {
  productId: string;
  quantity: number;
  shippingAddress: string;
  notes: string;
}

export async function placeOrder(
  user: User,
  buyerDisplayName: string,
  input: PlaceOrderInput
): Promise<string> {
  const qty = Math.floor(Number(input.quantity));
  const shippingAddress = input.shippingAddress.trim().slice(0, SCHEMA_LIMITS.SHIPPING_ADDRESS_MAX);
  const notes = input.notes.trim().slice(0, SCHEMA_LIMITS.NOTES_MAX);

  if (!Number.isInteger(qty) || qty < 1 || qty > SCHEMA_LIMITS.MAX_ORDER_QTY) {
    throw new Error('Order quantity must be a whole number between 1 and 10,000.');
  }
  if (shippingAddress.length < SCHEMA_LIMITS.SHIPPING_ADDRESS_MIN) {
    throw new Error('Please enter a valid shipping address (at least 5 characters).');
  }

  const orderId = generateId('ord');
  const orderNumber = generateOrderNumber();
  const productRef = doc(db, 'products', input.productId);
  const orderRef = doc(db, 'orders', orderId);

  try {
    await runTransaction(db, async (transaction) => {
      const productSnap = await transaction.get(productRef);
      if (!productSnap.exists()) {
        throw new Error('Selected product no longer exists.');
      }
      const product = productSnap.data() as Omit<Product, 'id'>;
      if (!product.active) {
        throw new Error('This product is currently inactive and unavailable for ordering.');
      }
      if (product.stockQuantity < qty) {
        throw new Error(`Only ${product.stockQuantity} units available in stock.`);
      }

      const totalAmount = Math.round(product.unitPrice * qty * 100) / 100;

      transaction.set(orderRef, {
        orderNumber,
        buyerId: user.uid,
        buyerName: buyerDisplayName.trim().slice(0, SCHEMA_LIMITS.DISPLAY_NAME_MAX) || 'Buyer',
        buyerEmail: (user.email || '').trim().slice(0, 200),
        productId: input.productId,
        productSku: product.sku,
        productName: product.name,
        quantity: qty,
        unitPrice: product.unitPrice,
        totalAmount,
        shippingAddress,
        notes,
        status: 'Pending',
        trackingCode: '',
        feedbackSubmitted: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      transaction.update(productRef, {
        stockQuantity: product.stockQuantity - qty,
        lastOrderId: orderId,
        updatedAt: serverTimestamp(),
      });
    });

    return orderId;
  } catch (error) {
    if (
      error instanceof Error &&
      (error.message.includes('available in stock') ||
        error.message.includes('no longer exists') ||
        error.message.includes('currently inactive'))
    ) {
      throw error;
    }
    handleFirestoreError(error, OperationType.WRITE, `orders/${orderId}`);
  }
}

export async function cancelPendingOrder(order: Order): Promise<void> {
  const orderRef = doc(db, 'orders', order.id);
  const productRef = doc(db, 'products', order.productId);

  try {
    await runTransaction(db, async (transaction) => {
      const orderSnap = await transaction.get(orderRef);
      const productSnap = await transaction.get(productRef);
      if (!orderSnap.exists()) {
        throw new Error('Order not found.');
      }
      const currentOrder = orderSnap.data() as Omit<Order, 'id'>;
      if (currentOrder.status !== 'Pending') {
        throw new Error('Only Pending orders can be cancelled by the buyer.');
      }

      transaction.update(orderRef, {
        status: 'Cancelled',
        updatedAt: serverTimestamp(),
      });

      if (productSnap.exists()) {
        const currentProduct = productSnap.data() as Omit<Product, 'id'>;
        transaction.update(productRef, {
          stockQuantity: currentProduct.stockQuantity + currentOrder.quantity,
          lastOrderId: order.id,
          updatedAt: serverTimestamp(),
        });
      }
    });
  } catch (error) {
    if (error instanceof Error && error.message.includes('Only Pending orders')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.UPDATE, `orders/${order.id}`);
  }
}

export async function adminUpdateOrderStatus(
  order: Order,
  newStatus: OrderStatus,
  trackingCode: string
): Promise<void> {
  const cleanTracking = trackingCode.trim().slice(0, SCHEMA_LIMITS.TRACKING_CODE_MAX);
  const orderRef = doc(db, 'orders', order.id);
  const productRef = doc(db, 'products', order.productId);

  try {
    await runTransaction(db, async (transaction) => {
      const orderSnap = await transaction.get(orderRef);
      if (!orderSnap.exists()) throw new Error('Order not found.');
      const current = orderSnap.data() as Omit<Order, 'id'>;

      const restoringStock =
        newStatus === 'Cancelled' && current.status !== 'Cancelled' && current.status !== 'Delivered';

      const productSnap = restoringStock ? await transaction.get(productRef) : null;

      transaction.update(orderRef, {
        status: newStatus,
        trackingCode: cleanTracking,
        updatedAt: serverTimestamp(),
      });

      if (restoringStock && productSnap && productSnap.exists()) {
        const prod = productSnap.data() as Omit<Product, 'id'>;
        transaction.update(productRef, {
          stockQuantity: prod.stockQuantity + current.quantity,
          updatedAt: serverTimestamp(),
        });
      }
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `orders/${order.id}`);
  }
}

export interface SubmitFeedbackInput {
  rating: number;
  condition: FeedbackCondition;
  comment: string;
}

export async function submitOrderFeedback(
  user: User,
  buyerName: string,
  order: Order,
  input: SubmitFeedbackInput
): Promise<void> {
  const rating = Math.min(5, Math.max(1, Math.floor(Number(input.rating))));
  const comment = input.comment.trim().slice(0, SCHEMA_LIMITS.COMMENT_MAX);
  if (comment.length < SCHEMA_LIMITS.COMMENT_MIN) {
    throw new Error('Inspection notes must be at least 3 characters.');
  }

  const orderRef = doc(db, 'orders', order.id);
  const feedbackRef = doc(db, 'feedback', order.id);

  try {
    await runTransaction(db, async (transaction) => {
      const orderSnap = await transaction.get(orderRef);
      if (!orderSnap.exists()) throw new Error('Order not found.');
      const current = orderSnap.data() as Omit<Order, 'id'>;
      if (current.status !== 'Delivered') {
        throw new Error('Feedback can only be submitted after goods are delivered.');
      }
      if (current.feedbackSubmitted) {
        throw new Error('Feedback has already been recorded for this order.');
      }

      transaction.set(feedbackRef, {
        orderId: order.id,
        orderNumber: current.orderNumber,
        productId: current.productId,
        productName: current.productName,
        buyerId: user.uid,
        buyerName: buyerName.trim().slice(0, SCHEMA_LIMITS.DISPLAY_NAME_MAX) || current.buyerName,
        rating,
        condition: input.condition,
        comment,
        adminResponse: '',
        resolved: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      transaction.update(orderRef, {
        feedbackSubmitted: true,
        updatedAt: serverTimestamp(),
      });
    });
  } catch (error) {
    if (
      error instanceof Error &&
      (error.message.includes('only be submitted') || error.message.includes('already been recorded'))
    ) {
      throw error;
    }
    handleFirestoreError(error, OperationType.CREATE, `feedback/${order.id}`);
  }
}

export async function respondToFeedback(
  feedbackId: string,
  adminResponse: string,
  resolved: boolean
): Promise<void> {
  const cleanResponse = adminResponse.trim().slice(0, SCHEMA_LIMITS.ADMIN_RESPONSE_MAX);
  const path = `feedback/${feedbackId}`;
  try {
    await updateDoc(doc(db, 'feedback', feedbackId), {
      adminResponse: cleanResponse,
      resolved: Boolean(resolved),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

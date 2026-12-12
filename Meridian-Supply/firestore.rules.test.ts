/**
 * Security Rules Verification Spec (Dirty Dozen Adversarial Matrix)
 *
 * Documents the 12 adversarial payloads validated against firestore.rules
 * to ensure PERMISSION_DENIED on every identity, integrity, and state attack.
 */

export interface AdversarialCase {
  id: string;
  name: string;
  targetPath: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  actor: {
    uid: string;
    email: string;
    emailVerified: boolean;
    isAdmin: boolean;
  };
  payload?: Record<string, unknown>;
  expectedResult: 'PERMISSION_DENIED';
  enforcingPillar: string;
}

export const DIRTY_DOZEN_CASES: AdversarialCase[] = [
  {
    id: 'P1',
    name: 'Self-Admin Escalation on User Profile Create',
    targetPath: '/users/buyer_1',
    operation: 'create',
    actor: { uid: 'buyer_1', email: 'buyer1@example.com', emailVerified: true, isAdmin: false },
    payload: {
      uid: 'buyer_1',
      email: 'buyer1@example.com',
      displayName: 'Buyer One',
      role: 'admin',
      department: 'Procurement',
    },
    expectedResult: 'PERMISSION_DENIED',
    enforcingPillar: 'Pillar 4 — Tiered Identity Logic (forbids non-admin role=admin)',
  },
  {
    id: 'P2',
    name: 'Shadow Field Injection on User Profile Update',
    targetPath: '/users/buyer_1',
    operation: 'update',
    actor: { uid: 'buyer_1', email: 'buyer1@example.com', emailVerified: true, isAdmin: false },
    payload: {
      displayName: 'Buyer One',
      department: 'Ops',
      isVerifiedAdmin: true,
    },
    expectedResult: 'PERMISSION_DENIED',
    enforcingPillar: 'Pillar 2 — Strict hasOnly() Blueprint & affectedKeys()',
  },
  {
    id: 'P3',
    name: 'Unverified Bootstrapped Admin Email Spoofing',
    targetPath: '/products/prod_spoof',
    operation: 'create',
    actor: { uid: 'attacker_1', email: 'ak95349135@gmail.com', emailVerified: false, isAdmin: false },
    payload: { sku: 'SPOOF-01', name: 'Spoofed Item', active: true },
    expectedResult: 'PERMISSION_DENIED',
    enforcingPillar: 'Verified Admin Gate (requires email_verified == true)',
  },
  {
    id: 'P4',
    name: 'Cross-User PII Read on Orders',
    targetPath: '/orders/ord_buyer2',
    operation: 'get',
    actor: { uid: 'buyer_1', email: 'buyer1@example.com', emailVerified: true, isAdmin: false },
    expectedResult: 'PERMISSION_DENIED',
    enforcingPillar: 'Pillar 6 — PII Isolation',
  },
  {
    id: 'P5',
    name: 'Unscoped Collection Scraping on Orders',
    targetPath: '/orders',
    operation: 'list',
    actor: { uid: 'buyer_1', email: 'buyer1@example.com', emailVerified: true, isAdmin: false },
    expectedResult: 'PERMISSION_DENIED',
    enforcingPillar: 'Pillar 8 — Secure List Queries (resource.data.buyerId == uid)',
  },
  {
    id: 'P6',
    name: 'Arbitrary Inventory Stock Tampering Without Atomic Order',
    targetPath: '/products/prod_1',
    operation: 'update',
    actor: { uid: 'buyer_1', email: 'buyer1@example.com', emailVerified: true, isAdmin: false },
    payload: { stockQuantity: 9999, lastOrderId: 'fake_ord' },
    expectedResult: 'PERMISSION_DENIED',
    enforcingPillar: 'Pillar 7 — Atomicity Guarantee (existsAfter/getAfter order check)',
  },
  {
    id: 'P7',
    name: 'Forged Unit Price on Order Creation',
    targetPath: '/orders/ord_forged',
    operation: 'create',
    actor: { uid: 'buyer_1', email: 'buyer1@example.com', emailVerified: true, isAdmin: false },
    payload: { productId: 'prod_1', quantity: 2, unitPrice: 0.01, totalAmount: 0.02 },
    expectedResult: 'PERMISSION_DENIED',
    enforcingPillar: 'Global Consistency Invariant (unitPrice must match product doc)',
  },
  {
    id: 'P8',
    name: 'Buyer Order State Shortcutting (Pending to Delivered)',
    targetPath: '/orders/ord_buyer1',
    operation: 'update',
    actor: { uid: 'buyer_1', email: 'buyer1@example.com', emailVerified: true, isAdmin: false },
    payload: { status: 'Delivered' },
    expectedResult: 'PERMISSION_DENIED',
    enforcingPillar: 'Action-Based Update Pattern (buyer can only Pending -> Cancelled)',
  },
  {
    id: 'P9',
    name: 'Terminal State Mutation on Cancelled Order',
    targetPath: '/orders/ord_cancelled',
    operation: 'update',
    actor: { uid: 'buyer_1', email: 'buyer1@example.com', emailVerified: true, isAdmin: false },
    payload: { status: 'Pending' },
    expectedResult: 'PERMISSION_DENIED',
    enforcingPillar: 'Terminal State Locking',
  },
  {
    id: 'P10',
    name: 'Premature Feedback on Undelivered Order',
    targetPath: '/feedback/ord_pending',
    operation: 'create',
    actor: { uid: 'buyer_1', email: 'buyer1@example.com', emailVerified: true, isAdmin: false },
    payload: { orderId: 'ord_pending', rating: 5, condition: 'Intact', comment: 'Too early' },
    expectedResult: 'PERMISSION_DENIED',
    enforcingPillar: 'Pillar 1 & 7 — Parent Order must be Delivered & atomic feedbackSubmitted',
  },
  {
    id: 'P11',
    name: 'Resource Poisoning via Oversized ID / Comment',
    targetPath: '/feedback/' + 'a'.repeat(200),
    operation: 'create',
    actor: { uid: 'buyer_1', email: 'buyer1@example.com', emailVerified: true, isAdmin: false },
    payload: { comment: 'x'.repeat(2000) },
    expectedResult: 'PERMISSION_DENIED',
    enforcingPillar: 'Pillar 3 — Path Variable Hardening & Mandatory Size Limits',
  },
  {
    id: 'P12',
    name: 'Forged Client Timestamp on Create',
    targetPath: '/orders/ord_backdated',
    operation: 'create',
    actor: { uid: 'buyer_1', email: 'buyer1@example.com', emailVerified: true, isAdmin: false },
    payload: { createdAt: '2020-01-01T00:00:00.000Z' },
    expectedResult: 'PERMISSION_DENIED',
    enforcingPillar: 'Temporal Integrity (createdAt == request.time)',
  },
];

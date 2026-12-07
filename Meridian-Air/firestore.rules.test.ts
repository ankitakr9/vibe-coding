/**
 * Phase 0 Security Specification Test Suite for Meridian Air Firestore Rules.
 * Verifies the "Dirty Dozen" adversarial payloads against the Eight Pillars.
 */

export interface AdversarialTestCase {
  id: number;
  name: string;
  pillar: string;
  collectionPath: string;
  operation: 'create' | 'update' | 'get' | 'list' | 'delete';
  auth: { uid: string; email: string; email_verified: boolean } | null;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_CASES: AdversarialTestCase[] = [
  {
    id: 1,
    name: 'Shadow Field Privilege Escalation on User Profile',
    pillar: 'Pillar 2 - Validation Blueprints (hasOnly)',
    collectionPath: '/users/userA',
    operation: 'create',
    auth: { uid: 'userA', email: 'a@example.com', email_verified: true },
    payload: {
      uid: 'userA',
      displayName: 'Alice',
      email: 'a@example.com',
      isAdmin: true,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Unauthorized Admin Registry Write',
    pillar: 'Pillar 4 - Tiered Identity Logic',
    collectionPath: '/admins/userA',
    operation: 'create',
    auth: { uid: 'userA', email: 'a@example.com', email_verified: true },
    payload: {
      uid: 'userA',
      email: 'a@example.com',
      grantedBy: 'userA',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Unverified Admin Email Spoof Attack',
    pillar: 'Red Team - Email Spoofing Guard',
    collectionPath: '/flights/MA402',
    operation: 'create',
    auth: { uid: 'spoofUid', email: 'ak95349135@gmail.com', email_verified: false },
    payload: { flightNumber: 'MA402' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Cross-User Passenger PII Read',
    pillar: 'Pillar 6 - PII Isolation',
    collectionPath: '/bookings/bk_userA_1',
    operation: 'get',
    auth: { uid: 'userB', email: 'b@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Unscoped Booking Collection Scraping',
    pillar: 'Pillar 8 - Secure List Queries',
    collectionPath: '/bookings',
    operation: 'list',
    auth: { uid: 'userB', email: 'b@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Booking Owner UID Spoofing',
    pillar: 'Pillar 2 - Identity Integrity',
    collectionPath: '/bookings/bk_spoof',
    operation: 'create',
    auth: { uid: 'userB', email: 'b@example.com', email_verified: true },
    payload: {
      userId: 'userA',
      flightId: 'MA402',
      seatNumber: '4A',
      status: 'confirmed',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Orphaned Booking Without Atomic Seat Lock',
    pillar: 'Pillar 7 - Atomicity Guarantee (existsAfter)',
    collectionPath: '/bookings/bk_orphan',
    operation: 'create',
    auth: { uid: 'userA', email: 'a@example.com', email_verified: true },
    payload: {
      userId: 'userA',
      flightId: 'MA402',
      seatNumber: '5B',
      status: 'confirmed',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Passenger Flight Price Tampering',
    pillar: 'Pillar 4 - Action-Based Update (affectedKeys)',
    collectionPath: '/flights/MA402',
    operation: 'update',
    auth: { uid: 'userA', email: 'a@example.com', email_verified: true },
    payload: {
      economyPrice: 1,
      availableSeats: 55,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Passenger Bulk Seat Inventory Drain',
    pillar: 'Pillar 4 - Delta Invariant (+1/-1)',
    collectionPath: '/flights/MA402',
    operation: 'update',
    auth: { uid: 'userA', email: 'a@example.com', email_verified: true },
    payload: {
      availableSeats: 0,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Re-opening Terminal Cancelled Booking',
    pillar: 'Terminal State Locking',
    collectionPath: '/bookings/bk_cancelled',
    operation: 'update',
    auth: { uid: 'userA', email: 'a@example.com', email_verified: true },
    payload: {
      status: 'confirmed',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Oversized / Malformed Document ID Poisoning',
    pillar: 'Pillar 3 - Path Variable Hardening',
    collectionPath: `/bookings/${'x'.repeat(150)}`,
    operation: 'create',
    auth: { uid: 'userA', email: 'a@example.com', email_verified: true },
    payload: { status: 'confirmed' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Backdated Client Timestamp Forgery',
    pillar: 'Temporal Integrity (request.time)',
    collectionPath: '/bookings/bk_forged_time',
    operation: 'create',
    auth: { uid: 'userA', email: 'a@example.com', email_verified: true },
    payload: {
      createdAt: '2020-01-01T00:00:00Z',
    },
    expected: 'PERMISSION_DENIED',
  },
];

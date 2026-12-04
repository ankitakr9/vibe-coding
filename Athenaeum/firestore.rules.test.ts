/**
 * Payload-First Security TDD specification for Athenaeum Firestore Rules.
 * Verifies all 12 adversarial payloads in security_spec.md against the Eight Pillars.
 */

export interface AdversarialTestCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  actor: {
    uid: string;
    email: string;
    email_verified: boolean;
  };
  payload?: Record<string, unknown>;
  expectedOutcome: 'PERMISSION_DENIED';
  enforcedByPillar: string;
}

export const DIRTY_DOZEN_TESTS: AdversarialTestCase[] = [
  {
    id: 1,
    name: 'Identity Spoofing on Loan Create',
    operation: 'create',
    path: '/loans/loan-spoof-1',
    actor: { uid: 'member-a', email: 'a@example.com', email_verified: true },
    payload: {
      bookId: 'book-1',
      bookTitle: 'Clean Code',
      bookAuthor: 'Robert C. Martin',
      bookIsbn: '978-0132350884',
      userId: 'member-b',
      borrowerName: 'Member B',
      status: 'issued',
      fineRatePerDay: 1.5,
      fineAmount: 0,
      finePaid: false,
    },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedByPillar: 'Pillar 2 (Identity Integrity: incoming().userId == request.auth.uid)',
  },
  {
    id: 2,
    name: 'Shadow Field Injection on Book Create',
    operation: 'create',
    path: '/books/book-shadow-1',
    actor: { uid: 'admin-1', email: 'ak95349135@gmail.com', email_verified: true },
    payload: {
      title: 'Shadow Book',
      author: 'Author',
      isbn: '978-0132350884',
      category: 'Computer Science',
      publishedYear: 2024,
      shelfLocation: 'QA-76',
      totalCopies: 3,
      availableCopies: 3,
      summary: 'Summary',
      coverKey: 'algorithms',
      isCatalogVisible: true,
      createdBy: 'admin-1',
      ghostAdminFlag: true,
    },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedByPillar: 'Pillar 2 (Strict Keys: data.keys().hasOnly(...))',
  },
  {
    id: 3,
    name: 'Self-Assigned Admin Role on User Profile',
    operation: 'create',
    path: '/users/member-a',
    actor: { uid: 'member-a', email: 'a@example.com', email_verified: true },
    payload: {
      uid: 'member-a',
      displayName: 'Member A',
      photoURL: '',
      role: 'admin',
    },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedByPillar: 'Pillar 4 (Prevent Self-Assigned Roles: role == "member")',
  },
  {
    id: 4,
    name: 'Non-Admin Self-Promotion in /admins',
    operation: 'create',
    path: '/admins/member-a',
    actor: { uid: 'member-a', email: 'a@example.com', email_verified: true },
    payload: {
      uid: 'member-a',
      grantedBy: 'member-a',
    },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedByPillar: 'Pillar 4 (Trusted Admin Gate: isAdmin())',
  },
  {
    id: 5,
    name: 'Unverified Email Admin Spoof',
    operation: 'create',
    path: '/books/book-spoof-email',
    actor: { uid: 'attacker', email: 'ak95349135@gmail.com', email_verified: false },
    payload: {
      title: 'Spoofed Book',
      author: 'Attacker',
      isbn: '978-0132350884',
      category: 'Computer Science',
      publishedYear: 2024,
      shelfLocation: 'QA-76',
      totalCopies: 1,
      availableCopies: 1,
      summary: 'Spoof attempt',
      coverKey: 'algorithms',
      isCatalogVisible: true,
      createdBy: 'attacker',
    },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedByPillar: 'Pillar 4 (Email Verification Gate: email_verified == true)',
  },
  {
    id: 6,
    name: 'Cross-User PII Read Attempt',
    operation: 'get',
    path: '/users/member-b/private/info',
    actor: { uid: 'member-a', email: 'a@example.com', email_verified: true },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedByPillar: 'Pillar 6 (PII Isolation: isOwner(userId) || isAdmin())',
  },
  {
    id: 7,
    name: 'Non-Atomic Orphaned Loan Create',
    operation: 'create',
    path: '/loans/loan-orphan-1',
    actor: { uid: 'member-a', email: 'a@example.com', email_verified: true },
    payload: {
      bookId: 'book-1',
      userId: 'member-a',
      status: 'issued',
    },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedByPillar: 'Pillar 7 (Atomicity Guarantee: getAfter() verifies book availableCopies - 1)',
  },
  {
    id: 8,
    name: 'Member Inventory & Metadata Tampering on Book',
    operation: 'update',
    path: '/books/book-1',
    actor: { uid: 'member-a', email: 'a@example.com', email_verified: true },
    payload: {
      title: 'Hacked Title',
      availableCopies: 99,
    },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedByPillar: 'Pillar 4 (Tiered Update Action: affectedKeys().hasOnly(["availableCopies", "updatedAt"]) and delta +/- 1)',
  },
  {
    id: 9,
    name: 'Terminal State Modification on Returned Loan',
    operation: 'update',
    path: '/loans/loan-returned-1',
    actor: { uid: 'member-a', email: 'a@example.com', email_verified: true },
    payload: {
      status: 'issued',
      fineAmount: 0,
      finePaid: true,
    },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedByPillar: 'Pillar 4 (Terminal State Locking: existing().status == "issued")',
  },
  {
    id: 10,
    name: 'Oversized / Malformed Document ID Poisoning',
    operation: 'create',
    path: '/loans/' + 'x'.repeat(200),
    actor: { uid: 'member-a', email: 'a@example.com', email_verified: true },
    payload: {},
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedByPillar: 'Pillar 3 (Path Variable Hardening: isValidId(loanId))',
  },
  {
    id: 11,
    name: 'Client-Forged Timestamp Backdating',
    operation: 'create',
    path: '/loans/loan-backdate-1',
    actor: { uid: 'member-a', email: 'a@example.com', email_verified: true },
    payload: {
      issuedAt: '2020-01-01T00:00:00Z',
    },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedByPillar: 'Pillar 4 (Temporal Integrity: incoming().issuedAt == request.time)',
  },
  {
    id: 12,
    name: 'Unfiltered List Query on Loans',
    operation: 'list',
    path: '/loans',
    actor: { uid: 'member-a', email: 'a@example.com', email_verified: true },
    expectedOutcome: 'PERMISSION_DENIED',
    enforcedByPillar: 'Pillar 8 (Secure List Queries: resource.data.userId == request.auth.uid)',
  },
];

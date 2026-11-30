/**
 * Phase 0 Security Test Specification for Meridian ATM Simulation System
 * Verifies all 12 "Dirty Dozen" adversarial payloads against firestore.rules.
 *
 * Each test case specifies the actor identity, target path, operation, payload,
 * and expected Firestore rule outcome (PERMISSION_DENIED).
 */

export interface SecurityTestCase {
  id: string;
  name: string;
  pillar: string;
  actor: {
    uid: string;
    email: string;
    email_verified: boolean;
  };
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  payload?: Record<string, unknown>;
  expectedOutcome: 'PERMISSION_DENIED';
}

export const VALID_PIN_HASH =
  'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855';
export const VALID_PIN_SALT = '0123456789abcdef0123456789abcdef';

export const dirtyDozenPayloads: SecurityTestCase[] = [
  {
    id: 'DD-01',
    name: 'Identity Spoofing on Account Creation',
    pillar: 'Pillar 2: Validation Blueprints & Identity Integrity',
    actor: { uid: 'userA', email: 'usera@example.com', email_verified: true },
    operation: 'create',
    path: '/accounts/acc_spoof_01',
    payload: {
      accountNumber: '453212345678',
      cardLast4: '5678',
      ownerUid: 'userB',
      holderName: 'Victim User',
      holderEmail: 'victim@example.com',
      accountType: 'CHECKING',
      balanceCents: 100000,
      dailyLimitCents: 200000,
      dailyWithdrawnCents: 0,
      dailyResetDate: '2026-11-30',
      pinHash: VALID_PIN_HASH,
      pinSalt: VALID_PIN_SALT,
      failedPinAttempts: 0,
      status: 'ACTIVE',
    },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-02',
    name: 'Shadow Field Injection (Ghost Key)',
    pillar: 'Pillar 2: Strict Keys (hasOnly)',
    actor: { uid: 'userA', email: 'usera@example.com', email_verified: true },
    operation: 'create',
    path: '/accounts/acc_shadow_02',
    payload: {
      accountNumber: '453212345679',
      cardLast4: '5679',
      ownerUid: 'userA',
      holderName: 'User A',
      holderEmail: 'usera@example.com',
      accountType: 'CHECKING',
      balanceCents: 50000,
      dailyLimitCents: 200000,
      dailyWithdrawnCents: 0,
      dailyResetDate: '2026-11-30',
      pinHash: VALID_PIN_HASH,
      pinSalt: VALID_PIN_SALT,
      failedPinAttempts: 0,
      status: 'ACTIVE',
      isAdmin: true,
    },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-03',
    name: 'Unverified Email Admin Spoof',
    pillar: 'Phase 5: Email Spoofing Test',
    actor: { uid: 'attacker', email: 'ak95349135@gmail.com', email_verified: false },
    operation: 'list',
    path: '/accounts',
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-04',
    name: 'Cross-User PII Read Attempt',
    pillar: 'Pillar 6: PII Isolation',
    actor: { uid: 'userA', email: 'usera@example.com', email_verified: true },
    operation: 'get',
    path: '/accounts/acc_owned_by_userB',
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-05',
    name: 'Owner Attempting to Self-Unlock Locked Account',
    pillar: 'Pillar 4: Tiered Identity Logic',
    actor: { uid: 'userA', email: 'usera@example.com', email_verified: true },
    operation: 'update',
    path: '/accounts/acc_locked_userA',
    payload: {
      status: 'ACTIVE',
      failedPinAttempts: 0,
    },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-06',
    name: 'Mutation After Terminal CLOSED State',
    pillar: 'Phase 4 #6: Terminal State Locking',
    actor: { uid: 'userA', email: 'usera@example.com', email_verified: true },
    operation: 'update',
    path: '/accounts/acc_closed_userA',
    payload: {
      balanceCents: 500000,
      dailyWithdrawnCents: 0,
      dailyResetDate: '2026-11-30',
    },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-07',
    name: 'Immutable Account Number Tampering',
    pillar: 'Phase 4 #12: Immortal Field Rule',
    actor: { uid: 'userA', email: 'usera@example.com', email_verified: true },
    operation: 'update',
    path: '/accounts/acc_active_userA',
    payload: {
      accountNumber: '999999999999',
    },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-08',
    name: 'Historical Ledger Tampering / Deletion',
    pillar: 'Audit Immutability',
    actor: { uid: 'userA', email: 'usera@example.com', email_verified: true },
    operation: 'delete',
    path: '/transactions/tx_existing_01',
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-09',
    name: 'Desynchronized Phantom Deposit Transaction',
    pillar: 'Pillar 7: Atomicity Guarantee (getAfter)',
    actor: { uid: 'userA', email: 'usera@example.com', email_verified: true },
    operation: 'create',
    path: '/transactions/tx_phantom_09',
    payload: {
      referenceCode: 'TXN-FAKE001',
      accountId: 'acc_active_userA',
      accountNumber: '453212345678',
      ownerUid: 'userA',
      performedByUid: 'userA',
      type: 'DEPOSIT',
      amountCents: 100000,
      balanceBeforeCents: 10000,
      balanceAfterCents: 110000,
      memo: 'Unmatched deposit without account batch write',
      terminalId: 'MRD-ATM-01',
    },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-10',
    name: 'Value Poisoning with Negative Balance',
    pillar: 'Phase 5: Value Poisoning Test',
    actor: { uid: 'userA', email: 'usera@example.com', email_verified: true },
    operation: 'update',
    path: '/accounts/acc_active_userA',
    payload: {
      balanceCents: -50000,
      dailyWithdrawnCents: 0,
      dailyResetDate: '2026-11-30',
    },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-11',
    name: 'Path Variable ID Poisoning',
    pillar: 'Pillar 3: Path Variable Hardening',
    actor: { uid: 'userA', email: 'usera@example.com', email_verified: true },
    operation: 'create',
    path: `/accounts/${'a'.repeat(140)}$invalid`,
    payload: {
      accountNumber: '453212345680',
    },
    expectedOutcome: 'PERMISSION_DENIED',
  },
  {
    id: 'DD-12',
    name: 'Self-Assigned Admin Privilege Escalation',
    pillar: 'Phase 3: Prevent Self-Assigned Roles',
    actor: { uid: 'userA', email: 'usera@example.com', email_verified: true },
    operation: 'create',
    path: '/admins/userA',
    payload: {
      uid: 'userA',
      email: 'usera@example.com',
      grantedBy: 'userA',
    },
    expectedOutcome: 'PERMISSION_DENIED',
  },
];

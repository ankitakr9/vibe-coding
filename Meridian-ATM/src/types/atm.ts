import type { Timestamp } from 'firebase/firestore';

export type AccountType = 'CHECKING' | 'SAVINGS';
export type AccountStatus = 'ACTIVE' | 'FROZEN' | 'LOCKED' | 'CLOSED';
export type TransactionType =
  | 'DEPOSIT'
  | 'WITHDRAWAL'
  | 'BALANCE_INQUIRY'
  | 'ADMIN_ADJUSTMENT';

export interface BankAccount {
  id: string;
  accountNumber: string;
  cardLast4: string;
  ownerUid: string;
  holderName: string;
  holderEmail: string;
  accountType: AccountType;
  balanceCents: number;
  dailyLimitCents: number;
  dailyWithdrawnCents: number;
  dailyResetDate: string;
  pinHash: string;
  pinSalt: string;
  failedPinAttempts: number;
  status: AccountStatus;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface AtmTransaction {
  id: string;
  referenceCode: string;
  accountId: string;
  accountNumber: string;
  ownerUid: string;
  performedByUid: string;
  type: TransactionType;
  amountCents: number;
  balanceBeforeCents: number;
  balanceAfterCents: number;
  memo: string;
  terminalId: string;
  createdAt: Timestamp | null;
}

export interface DenominationItem {
  bill: number;
  count: number;
}

export type AppView = 'terminal' | 'transactions' | 'cards' | 'admin';

// Blueprint validation constants synced verbatim with firebase-blueprint.json
export const BLUEPRINT_LIMITS = {
  HOLDER_NAME_MIN: 2,
  HOLDER_NAME_MAX: 100,
  EMAIL_MIN: 3,
  EMAIL_MAX: 254,
  MEMO_MIN: 1,
  MEMO_MAX: 200,
  ACCOUNT_NUMBER_PATTERN: /^[0-9]{12}$/,
  PIN_PATTERN: /^[0-9]{4}$/,
  MAX_BALANCE_CENTS: 10_000_000_000,
  MIN_DAILY_LIMIT_CENTS: 10_000, // $100
  MAX_DAILY_LIMIT_CENTS: 5_000_000, // $50,000
  MAX_SINGLE_DEPOSIT_CENTS: 5_000_000, // $50,000
  MAX_PIN_ATTEMPTS: 3,
  TERMINAL_ID: 'MRD-ATM-01',
  BOOTSTRAPPED_ADMIN_EMAIL: 'ak95349135@gmail.com',
} as const;

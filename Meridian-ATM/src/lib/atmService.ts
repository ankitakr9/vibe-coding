import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import {
  BLUEPRINT_LIMITS,
  type AccountStatus,
  type AccountType,
  type AtmTransaction,
  type BankAccount,
} from '../types/atm';
import {
  computeDenominations,
  formatCurrency,
  generateAccountNumber,
  generateDocId,
  generateReferenceCode,
  generateSalt,
  getTodayIsoDate,
  hashPin,
} from './crypto';
import { db, handleFirestoreError, OperationType } from './firebase';

function sanitizeString(value: string, maxLen: number): string {
  return value.trim().slice(0, maxLen);
}

export async function checkIsAdmin(uid: string, email: string | null): Promise<boolean> {
  if (email && email.toLowerCase() === BLUEPRINT_LIMITS.BOOTSTRAPPED_ADMIN_EMAIL) {
    return true;
  }
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export function subscribeUserAccounts(
  ownerUid: string,
  onData: (accounts: BankAccount[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const q = query(collection(db, 'accounts'), where('ownerUid', '==', ownerUid));
  return onSnapshot(
    q,
    (snapshot) => {
      const rows: BankAccount[] = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<BankAccount, 'id'>),
      }));
      rows.sort((a, b) => {
        const aTime = a.createdAt?.toMillis?.() ?? 0;
        const bTime = b.createdAt?.toMillis?.() ?? 0;
        return bTime - aTime;
      });
      onData(rows);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'accounts');
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) {
          onError(wrapped);
        }
      }
    }
  );
}

export function subscribeAllAccounts(
  onData: (accounts: BankAccount[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const q = query(collection(db, 'accounts'));
  return onSnapshot(
    q,
    (snapshot) => {
      const rows: BankAccount[] = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<BankAccount, 'id'>),
      }));
      rows.sort((a, b) => {
        const aTime = a.createdAt?.toMillis?.() ?? 0;
        const bTime = b.createdAt?.toMillis?.() ?? 0;
        return bTime - aTime;
      });
      onData(rows);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'accounts');
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) {
          onError(wrapped);
        }
      }
    }
  );
}

export function subscribeUserTransactions(
  ownerUid: string,
  onData: (transactions: AtmTransaction[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const q = query(collection(db, 'transactions'), where('ownerUid', '==', ownerUid));
  return onSnapshot(
    q,
    (snapshot) => {
      const rows: AtmTransaction[] = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<AtmTransaction, 'id'>),
      }));
      rows.sort((a, b) => {
        const aTime = a.createdAt?.toMillis?.() ?? Date.now();
        const bTime = b.createdAt?.toMillis?.() ?? Date.now();
        return bTime - aTime;
      });
      onData(rows);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'transactions');
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) {
          onError(wrapped);
        }
      }
    }
  );
}

export function subscribeAllTransactions(
  onData: (transactions: AtmTransaction[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const q = query(collection(db, 'transactions'));
  return onSnapshot(
    q,
    (snapshot) => {
      const rows: AtmTransaction[] = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<AtmTransaction, 'id'>),
      }));
      rows.sort((a, b) => {
        const aTime = a.createdAt?.toMillis?.() ?? Date.now();
        const bTime = b.createdAt?.toMillis?.() ?? Date.now();
        return bTime - aTime;
      });
      onData(rows);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'transactions');
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) {
          onError(wrapped);
        }
      }
    }
  );
}

export interface CreateAccountInput {
  ownerUid: string;
  holderName: string;
  holderEmail: string;
  accountType: AccountType;
  initialBalanceCents: number;
  dailyLimitCents?: number;
  pin: string;
}

export async function createBankAccount(input: CreateAccountInput): Promise<string> {
  if (!BLUEPRINT_LIMITS.PIN_PATTERN.test(input.pin)) {
    throw new Error('PIN must be exactly 4 numeric digits.');
  }
  const holderName = sanitizeString(input.holderName, BLUEPRINT_LIMITS.HOLDER_NAME_MAX);
  const holderEmail = sanitizeString(input.holderEmail, BLUEPRINT_LIMITS.EMAIL_MAX);
  if (holderName.length < BLUEPRINT_LIMITS.HOLDER_NAME_MIN) {
    throw new Error('Account holder name must be at least 2 characters.');
  }
  if (holderEmail.length < BLUEPRINT_LIMITS.EMAIL_MIN) {
    throw new Error('A valid email address is required.');
  }

  const balanceCents = Math.max(
    0,
    Math.min(Math.round(input.initialBalanceCents), BLUEPRINT_LIMITS.MAX_BALANCE_CENTS)
  );
  const dailyLimitCents = Math.max(
    BLUEPRINT_LIMITS.MIN_DAILY_LIMIT_CENTS,
    Math.min(
      Math.round(input.dailyLimitCents ?? 200_000),
      BLUEPRINT_LIMITS.MAX_DAILY_LIMIT_CENTS
    )
  );

  const accountId = generateDocId('acc');
  const accountNumber = generateAccountNumber();
  const cardLast4 = accountNumber.slice(8, 12);
  const pinSalt = generateSalt();
  const pinHash = await hashPin(input.pin, pinSalt);

  const path = `accounts/${accountId}`;
  try {
    await setDoc(doc(db, 'accounts', accountId), {
      accountNumber,
      cardLast4,
      ownerUid: input.ownerUid,
      holderName,
      holderEmail,
      accountType: input.accountType,
      balanceCents,
      dailyLimitCents,
      dailyWithdrawnCents: 0,
      dailyResetDate: getTodayIsoDate(),
      pinHash,
      pinSalt,
      failedPinAttempts: 0,
      status: 'ACTIVE',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return accountId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function recordPinAttempt(
  account: BankAccount,
  succeeded: boolean
): Promise<{ locked: boolean; attempts: number }> {
  const path = `accounts/${account.id}`;
  if (succeeded) {
    if (account.failedPinAttempts === 0) {
      return { locked: false, attempts: 0 };
    }
    try {
      await updateDoc(doc(db, 'accounts', account.id), {
        failedPinAttempts: 0,
        status: 'ACTIVE',
        updatedAt: serverTimestamp(),
      });
      return { locked: false, attempts: 0 };
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  }

  const nextAttempts = Math.min(account.failedPinAttempts + 1, 5);
  const willLock = nextAttempts >= BLUEPRINT_LIMITS.MAX_PIN_ATTEMPTS;
  try {
    await updateDoc(doc(db, 'accounts', account.id), {
      failedPinAttempts: nextAttempts,
      status: willLock ? 'LOCKED' : 'ACTIVE',
      updatedAt: serverTimestamp(),
    });
    return { locked: willLock, attempts: nextAttempts };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function changeAccountPin(accountId: string, newPin: string): Promise<void> {
  if (!BLUEPRINT_LIMITS.PIN_PATTERN.test(newPin)) {
    throw new Error('New PIN must be exactly 4 numeric digits.');
  }
  const pinSalt = generateSalt();
  const pinHash = await hashPin(newPin, pinSalt);
  const path = `accounts/${accountId}`;
  try {
    await updateDoc(doc(db, 'accounts', accountId), {
      pinHash,
      pinSalt,
      failedPinAttempts: 0,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function getEffectiveDailyWithdrawn(account: BankAccount): number {
  const today = getTodayIsoDate();
  return account.dailyResetDate === today ? account.dailyWithdrawnCents : 0;
}

export async function performWithdrawal(
  account: BankAccount,
  actorUid: string,
  amountCents: number
): Promise<AtmTransaction> {
  if (account.status !== 'ACTIVE') {
    throw new Error(`Account is currently ${account.status}. Withdrawals are disabled.`);
  }
  if (!Number.isInteger(amountCents) || amountCents <= 0) {
    throw new Error('Withdrawal amount must be greater than $0.00.');
  }
  if (amountCents % 1000 !== 0) {
    throw new Error('ATM dispenses cash in multiples of $10 only.');
  }
  if (amountCents > account.balanceCents) {
    throw new Error('Insufficient funds available for this withdrawal.');
  }

  const today = getTodayIsoDate();
  const usedToday = getEffectiveDailyWithdrawn(account);
  const newDailyWithdrawn = usedToday + amountCents;
  if (newDailyWithdrawn > account.dailyLimitCents) {
    const remaining = Math.max(0, account.dailyLimitCents - usedToday);
    throw new Error(
      `Exceeds daily withdrawal limit. Remaining today: ${formatCurrency(remaining)}.`
    );
  }

  const balanceBeforeCents = account.balanceCents;
  const balanceAfterCents = balanceBeforeCents - amountCents;
  const denominations = computeDenominations(amountCents);
  const billSummary = denominations.map((d) => `$${d.bill}x${d.count}`).join(', ');
  const memo = sanitizeString(
    `ATM Cash Withdrawal (${billSummary})`,
    BLUEPRINT_LIMITS.MEMO_MAX
  );

  const txId = generateDocId('tx');
  const referenceCode = generateReferenceCode();
  const batch = writeBatch(db);

  batch.update(doc(db, 'accounts', account.id), {
    balanceCents: balanceAfterCents,
    dailyWithdrawnCents: newDailyWithdrawn,
    dailyResetDate: today,
    updatedAt: serverTimestamp(),
  });

  const txData = {
    referenceCode,
    accountId: account.id,
    accountNumber: account.accountNumber,
    ownerUid: account.ownerUid,
    performedByUid: actorUid,
    type: 'WITHDRAWAL' as const,
    amountCents,
    balanceBeforeCents,
    balanceAfterCents,
    memo,
    terminalId: BLUEPRINT_LIMITS.TERMINAL_ID,
    createdAt: serverTimestamp(),
  };

  batch.set(doc(db, 'transactions', txId), txData);

  try {
    await batch.commit();
    return { id: txId, ...txData, createdAt: null };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `transactions/${txId}`);
  }
}

export async function performDeposit(
  account: BankAccount,
  actorUid: string,
  amountCents: number,
  sourceLabel: string
): Promise<AtmTransaction> {
  if (account.status !== 'ACTIVE') {
    throw new Error(`Account is currently ${account.status}. Deposits are disabled.`);
  }
  if (!Number.isInteger(amountCents) || amountCents <= 0) {
    throw new Error('Deposit amount must be greater than $0.00.');
  }
  if (amountCents > BLUEPRINT_LIMITS.MAX_SINGLE_DEPOSIT_CENTS) {
    throw new Error(
      `Single ATM deposit cannot exceed ${formatCurrency(BLUEPRINT_LIMITS.MAX_SINGLE_DEPOSIT_CENTS)}.`
    );
  }

  const balanceBeforeCents = account.balanceCents;
  const balanceAfterCents = balanceBeforeCents + amountCents;
  if (balanceAfterCents > BLUEPRINT_LIMITS.MAX_BALANCE_CENTS) {
    throw new Error('Deposit would exceed maximum account balance capacity.');
  }

  const memo = sanitizeString(
    sourceLabel.trim() || 'ATM Cash Deposit',
    BLUEPRINT_LIMITS.MEMO_MAX
  );

  const txId = generateDocId('tx');
  const referenceCode = generateReferenceCode();
  const batch = writeBatch(db);

  batch.update(doc(db, 'accounts', account.id), {
    balanceCents: balanceAfterCents,
    updatedAt: serverTimestamp(),
  });

  const txData = {
    referenceCode,
    accountId: account.id,
    accountNumber: account.accountNumber,
    ownerUid: account.ownerUid,
    performedByUid: actorUid,
    type: 'DEPOSIT' as const,
    amountCents,
    balanceBeforeCents,
    balanceAfterCents,
    memo,
    terminalId: BLUEPRINT_LIMITS.TERMINAL_ID,
    createdAt: serverTimestamp(),
  };

  batch.set(doc(db, 'transactions', txId), txData);

  try {
    await batch.commit();
    return { id: txId, ...txData, createdAt: null };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `transactions/${txId}`);
  }
}

export async function logBalanceInquiry(
  account: BankAccount,
  actorUid: string
): Promise<AtmTransaction> {
  const txId = generateDocId('tx');
  const referenceCode = generateReferenceCode();
  const txData = {
    referenceCode,
    accountId: account.id,
    accountNumber: account.accountNumber,
    ownerUid: account.ownerUid,
    performedByUid: actorUid,
    type: 'BALANCE_INQUIRY' as const,
    amountCents: 0,
    balanceBeforeCents: account.balanceCents,
    balanceAfterCents: account.balanceCents,
    memo: 'ATM Balance Inquiry Receipt',
    terminalId: BLUEPRINT_LIMITS.TERMINAL_ID,
    createdAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'transactions', txId), txData);
    return { id: txId, ...txData, createdAt: null };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `transactions/${txId}`);
  }
}

export async function adminUpdateAccountStatus(
  accountId: string,
  status: AccountStatus,
  resetPinAttempts = false
): Promise<void> {
  const path = `accounts/${accountId}`;
  const payload: Record<string, unknown> = {
    status,
    updatedAt: serverTimestamp(),
  };
  if (resetPinAttempts) {
    payload.failedPinAttempts = 0;
  }
  try {
    await updateDoc(doc(db, 'accounts', accountId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminUpdateDailyLimit(
  account: BankAccount,
  dailyLimitCents: number
): Promise<void> {
  const clamped = Math.max(
    BLUEPRINT_LIMITS.MIN_DAILY_LIMIT_CENTS,
    Math.min(Math.round(dailyLimitCents), BLUEPRINT_LIMITS.MAX_DAILY_LIMIT_CENTS)
  );
  const adjustedWithdrawn = Math.min(account.dailyWithdrawnCents, clamped);
  const path = `accounts/${account.id}`;
  try {
    await updateDoc(doc(db, 'accounts', account.id), {
      dailyLimitCents: clamped,
      dailyWithdrawnCents: adjustedWithdrawn,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminResetPin(accountId: string, newPin: string): Promise<void> {
  if (!BLUEPRINT_LIMITS.PIN_PATTERN.test(newPin)) {
    throw new Error('Temporary PIN must be exactly 4 digits.');
  }
  const pinSalt = generateSalt();
  const pinHash = await hashPin(newPin, pinSalt);
  const path = `accounts/${accountId}`;
  try {
    await updateDoc(doc(db, 'accounts', accountId), {
      pinHash,
      pinSalt,
      failedPinAttempts: 0,
      status: 'ACTIVE',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminAdjustBalance(
  account: BankAccount,
  adminUid: string,
  deltaCents: number,
  reason: string
): Promise<AtmTransaction> {
  if (!Number.isInteger(deltaCents) || deltaCents === 0) {
    throw new Error('Adjustment amount must be non-zero.');
  }
  const balanceBeforeCents = account.balanceCents;
  const balanceAfterCents = balanceBeforeCents + deltaCents;
  if (balanceAfterCents < 0) {
    throw new Error('Adjustment cannot reduce balance below $0.00.');
  }
  if (balanceAfterCents > BLUEPRINT_LIMITS.MAX_BALANCE_CENTS) {
    throw new Error('Adjustment exceeds maximum account balance limit.');
  }

  const cleanReason = sanitizeString(reason, BLUEPRINT_LIMITS.MEMO_MAX);
  if (!cleanReason) {
    throw new Error('An audit reason is required for administrative adjustments.');
  }

  const txId = generateDocId('tx');
  const referenceCode = generateReferenceCode();
  const batch = writeBatch(db);

  batch.update(doc(db, 'accounts', account.id), {
    balanceCents: balanceAfterCents,
    updatedAt: serverTimestamp(),
  });

  const prefix = deltaCents > 0 ? 'Admin Credit: ' : 'Admin Debit: ';
  const memo = sanitizeString(`${prefix}${cleanReason}`, BLUEPRINT_LIMITS.MEMO_MAX);

  const txData = {
    referenceCode,
    accountId: account.id,
    accountNumber: account.accountNumber,
    ownerUid: account.ownerUid,
    performedByUid: adminUid,
    type: 'ADMIN_ADJUSTMENT' as const,
    amountCents: Math.abs(deltaCents),
    balanceBeforeCents,
    balanceAfterCents,
    memo,
    terminalId: 'MRD-ADMIN-01',
    createdAt: serverTimestamp(),
  };

  batch.set(doc(db, 'transactions', txId), txData);

  try {
    await batch.commit();
    return { id: txId, ...txData, createdAt: null };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `transactions/${txId}`);
  }
}

export async function adminDeleteAccount(accountId: string): Promise<void> {
  const path = `accounts/${accountId}`;
  try {
    await deleteDoc(doc(db, 'accounts', accountId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function exportTransactionsToCsv(transactions: AtmTransaction[], filename: string): void {
  const headers = [
    'Reference Code',
    'Date & Time',
    'Account Number',
    'Type',
    'Amount (USD)',
    'Balance Before (USD)',
    'Balance After (USD)',
    'Terminal ID',
    'Memo',
  ];

  const escapeCsv = (val: string) => `"${val.replace(/"/g, '""')}"`;

  const rows = transactions.map((tx) => {
    const dt =
      tx.createdAt && typeof tx.createdAt.toDate === 'function'
        ? tx.createdAt.toDate().toISOString()
        : new Date().toISOString();
    const signedCents =
      tx.type === 'WITHDRAWAL'
        ? -tx.amountCents
        : tx.type === 'ADMIN_ADJUSTMENT' && tx.balanceAfterCents < tx.balanceBeforeCents
          ? -tx.amountCents
          : tx.amountCents;
    return [
      tx.referenceCode,
      dt,
      tx.accountNumber,
      tx.type,
      (signedCents / 100).toFixed(2),
      (tx.balanceBeforeCents / 100).toFixed(2),
      (tx.balanceAfterCents / 100).toFixed(2),
      tx.terminalId,
      tx.memo,
    ]
      .map(escapeCsv)
      .join(',');
  });

  const csvContent = [headers.map(escapeCsv).join(','), ...rows].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

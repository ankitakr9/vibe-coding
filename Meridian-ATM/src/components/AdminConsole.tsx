import React, { useMemo, useState } from 'react';
import {
  Ban,
  CheckCircle2,
  DollarSign,
  KeyRound,
  Plus,
  Search,
  Snowflake,
  Trash2,
  Unlock,
  X,
} from 'lucide-react';
import {
  adminAdjustBalance,
  adminDeleteAccount,
  adminResetPin,
  adminUpdateAccountStatus,
  adminUpdateDailyLimit,
} from '../lib/atmService';
import { formatAccountNumber, formatCurrency } from '../lib/crypto';
import {
  BLUEPRINT_LIMITS,
  type AccountStatus,
  type AtmTransaction,
  type BankAccount,
} from '../types/atm';
import { StatusLabel } from './EmvCard';
import { OpenAccountModal } from './OpenAccountModal';
import { TransactionHistory } from './TransactionHistory';

interface AdminConsoleProps {
  adminUid: string;
  adminEmail: string;
  accounts: BankAccount[];
  transactions: AtmTransaction[];
  loading: boolean;
}

type AdminTab = 'ACCOUNTS' | 'LEDGER';
type StatusFilter = 'ALL' | AccountStatus;

export function AdminConsole({
  adminUid,
  adminEmail,
  accounts,
  transactions,
  loading,
}: AdminConsoleProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('ACCOUNTS');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');
  const [search, setSearch] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);

  // Action Modals
  const [adjustTarget, setAdjustTarget] = useState<BankAccount | null>(null);
  const [adjustDirection, setAdjustDirection] = useState<'CREDIT' | 'DEBIT'>('CREDIT');
  const [adjustDollars, setAdjustDollars] = useState('');
  const [adjustReason, setAdjustReason] = useState('');

  const [pinResetTarget, setPinResetTarget] = useState<BankAccount | null>(null);
  const [tempPin, setTempPin] = useState('');

  const [limitTarget, setLimitTarget] = useState<BankAccount | null>(null);
  const [newLimitDollars, setNewLimitDollars] = useState('');

  const [deleteTarget, setDeleteTarget] = useState<BankAccount | null>(null);

  const [busyId, setBusyId] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const stats = useMemo(() => {
    let totalBalanceCents = 0;
    let activeCount = 0;
    let restrictedCount = 0;
    for (const acc of accounts) {
      totalBalanceCents += acc.balanceCents;
      if (acc.status === 'ACTIVE') activeCount += 1;
      if (acc.status === 'FROZEN' || acc.status === 'LOCKED') restrictedCount += 1;
    }
    return {
      totalBalanceCents,
      activeCount,
      restrictedCount,
      totalTransactions: transactions.length,
    };
  }, [accounts, transactions]);

  const filteredAccounts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return accounts.filter((acc) => {
      if (statusFilter !== 'ALL' && acc.status !== statusFilter) return false;
      if (q) {
        const hit =
          acc.holderName.toLowerCase().includes(q) ||
          acc.holderEmail.toLowerCase().includes(q) ||
          acc.accountNumber.includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [accounts, statusFilter, search]);

  const handleStatusChange = async (
    account: BankAccount,
    nextStatus: AccountStatus,
    resetAttempts = false
  ) => {
    setBusyId(account.id);
    setBanner(null);
    try {
      await adminUpdateAccountStatus(account.id, nextStatus, resetAttempts);
      setBanner({
        type: 'success',
        text: `Account ${formatAccountNumber(account.accountNumber, true)} set to ${nextStatus}.`,
      });
    } catch (err) {
      setBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'Status update failed.',
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleAdjustSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustTarget) return;
    const dollars = Number(adjustDollars);
    if (!Number.isFinite(dollars) || dollars <= 0) {
      setBanner({ type: 'error', text: 'Enter a positive adjustment amount.' });
      return;
    }
    const deltaCents = Math.round(dollars * 100) * (adjustDirection === 'CREDIT' ? 1 : -1);
    setBusyId(adjustTarget.id);
    setBanner(null);
    try {
      await adminAdjustBalance(adjustTarget, adminUid, deltaCents, adjustReason);
      setBanner({
        type: 'success',
        text: `Applied ${adjustDirection.toLowerCase()} of ${formatCurrency(Math.abs(deltaCents))} to ${adjustTarget.holderName}.`,
      });
      setAdjustTarget(null);
      setAdjustDollars('');
      setAdjustReason('');
    } catch (err) {
      setBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'Balance adjustment failed.',
      });
    } finally {
      setBusyId(null);
    }
  };

  const handlePinResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pinResetTarget) return;
    if (!BLUEPRINT_LIMITS.PIN_PATTERN.test(tempPin)) {
      setBanner({ type: 'error', text: 'Temporary PIN must be exactly 4 numeric digits.' });
      return;
    }
    setBusyId(pinResetTarget.id);
    setBanner(null);
    try {
      await adminResetPin(pinResetTarget.id, tempPin);
      setBanner({
        type: 'success',
        text: `PIN reset and card unlocked for ${pinResetTarget.holderName} (•••• ${pinResetTarget.cardLast4}).`,
      });
      setPinResetTarget(null);
      setTempPin('');
    } catch (err) {
      setBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'PIN reset failed.',
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleLimitSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!limitTarget) return;
    const dollars = Number(newLimitDollars);
    if (!Number.isFinite(dollars) || dollars < 100 || dollars > 50000) {
      setBanner({ type: 'error', text: 'Daily limit must be between $100 and $50,000.' });
      return;
    }
    setBusyId(limitTarget.id);
    setBanner(null);
    try {
      await adminUpdateDailyLimit(limitTarget, Math.round(dollars * 100));
      setBanner({
        type: 'success',
        text: `Daily ATM limit updated to ${formatCurrency(Math.round(dollars * 100))} for ${limitTarget.holderName}.`,
      });
      setLimitTarget(null);
      setNewLimitDollars('');
    } catch (err) {
      setBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to update daily limit.',
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setBusyId(deleteTarget.id);
    setBanner(null);
    try {
      await adminDeleteAccount(deleteTarget.id);
      setBanner({
        type: 'success',
        text: `Removed account ${formatAccountNumber(deleteTarget.accountNumber, true)}. Historical ledger records remain preserved.`,
      });
      setDeleteTarget(null);
    } catch (err) {
      setBanner({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to delete account.',
      });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-slate-500">
            Administration · Account Governance &amp; System Audit
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 mt-1">
            Admin Account Console
          </h1>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
            <button
              type="button"
              onClick={() => setActiveTab('ACCOUNTS')}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'ACCOUNTS'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Accounts ({accounts.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('LEDGER')}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'LEDGER'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              System Ledger ({transactions.length})
            </button>
          </div>
          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-teal-700 rounded-lg hover:bg-teal-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Provision Account
          </button>
        </div>
      </div>

      {banner && (
        <div
          role={banner.type === 'error' ? 'alert' : 'status'}
          className={`p-4 rounded-xl border text-sm flex items-center justify-between gap-4 ${
            banner.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-red-50 border-red-200 text-red-900'
          }`}
        >
          <span>{banner.text}</span>
          <button
            type="button"
            onClick={() => setBanner(null)}
            aria-label="Dismiss notification"
            className="p-1 opacity-70 hover:opacity-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* System KPI Row */}
      <div className="bg-white border border-slate-200 rounded-xl grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 divide-x divide-slate-200">
        <div className="p-5">
          <div className="text-xs text-slate-500">Total Managed Balances</div>
          <div className="font-mono tabular-nums text-xl font-bold text-slate-900 mt-1">
            {formatCurrency(stats.totalBalanceCents)}
          </div>
        </div>
        <div className="p-5">
          <div className="text-xs text-slate-500">Active Accounts</div>
          <div className="font-mono tabular-nums text-xl font-bold text-emerald-700 mt-1">
            {stats.activeCount}
          </div>
        </div>
        <div className="p-5">
          <div className="text-xs text-slate-500">Frozen / PIN Locked</div>
          <div className="font-mono tabular-nums text-xl font-bold text-amber-700 mt-1">
            {stats.restrictedCount}
          </div>
        </div>
        <div className="p-5">
          <div className="text-xs text-slate-500">Total Audit Entries</div>
          <div className="font-mono tabular-nums text-xl font-bold text-slate-900 mt-1">
            {stats.totalTransactions}
          </div>
        </div>
      </div>

      {activeTab === 'LEDGER' ? (
        <TransactionHistory
          transactions={transactions}
          accounts={accounts}
          loading={loading}
          isAdminLedger
        />
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto">
              {(['ALL', 'ACTIVE', 'FROZEN', 'LOCKED', 'CLOSED'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    statusFilter === st
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {st === 'ALL'
                    ? 'All'
                    : st === 'ACTIVE'
                      ? 'Active'
                      : st === 'FROZEN'
                        ? 'Frozen'
                        : st === 'LOCKED'
                          ? 'PIN Locked'
                          : 'Closed'}
                </button>
              ))}
            </div>

            <div className="relative min-w-[240px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                placeholder="Search holder, email, account..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-lg bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-teal-700"
              />
            </div>
          </div>

          {loading ? (
            <div className="p-6 space-y-3">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-12 bg-slate-100 rounded animate-pulse" />
              ))}
            </div>
          ) : filteredAccounts.length === 0 ? (
            <div className="py-14 px-6 text-center">
              <p className="text-sm font-semibold text-slate-900">No accounts found</p>
              <p className="text-xs text-slate-500 mt-1">
                Provision a new customer account or clear your current status filter.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-semibold text-slate-500">
                    <th className="py-3 px-4">Account Holder</th>
                    <th className="py-3 px-4">Account Number</th>
                    <th className="py-3 px-4">Type</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Balance</th>
                    <th className="py-3 px-4 text-right">Daily Limit</th>
                    <th className="py-3 px-4 text-right">Administrative Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {filteredAccounts.map((acc) => {
                    const isBusy = busyId === acc.id;
                    return (
                      <tr key={acc.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3.5 px-4">
                          <div className="font-semibold text-slate-900">{acc.holderName}</div>
                          <div className="text-[11px] text-slate-500">{acc.holderEmail}</div>
                        </td>
                        <td className="py-3.5 px-4 font-mono tabular-nums text-slate-800 whitespace-nowrap">
                          {formatAccountNumber(acc.accountNumber, false)}
                        </td>
                        <td className="py-3.5 px-4 text-slate-600 whitespace-nowrap">
                          {acc.accountType === 'CHECKING' ? 'Checking' : 'Savings'}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <StatusLabel status={acc.status} />
                          {acc.failedPinAttempts > 0 && (
                            <div className="text-[11px] text-slate-500 mt-0.5 font-mono tabular-nums">
                              PIN fails: {acc.failedPinAttempts}/3
                            </div>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono tabular-nums font-semibold text-slate-900 whitespace-nowrap">
                          {formatCurrency(acc.balanceCents)}
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-600 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => {
                              setLimitTarget(acc);
                              setNewLimitDollars(String(Math.round(acc.dailyLimitCents / 100)));
                            }}
                            className="hover:text-teal-700 underline decoration-dotted underline-offset-4 cursor-pointer"
                          >
                            {formatCurrency(acc.dailyLimitCents)}
                          </button>
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => {
                                setAdjustTarget(acc);
                                setAdjustDirection('CREDIT');
                                setAdjustDollars('');
                                setAdjustReason('');
                              }}
                              title="Adjust Balance"
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-300 text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                            >
                              <DollarSign className="w-3.5 h-3.5" />
                              Adjust
                            </button>

                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => {
                                setPinResetTarget(acc);
                                setTempPin('');
                              }}
                              title="Reset PIN"
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-slate-300 text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                            >
                              <KeyRound className="w-3.5 h-3.5" />
                              PIN
                            </button>

                            {acc.status === 'ACTIVE' ? (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => void handleStatusChange(acc, 'FROZEN')}
                                title="Freeze Account"
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-amber-300 text-amber-800 hover:bg-amber-50 transition-colors cursor-pointer"
                              >
                                <Snowflake className="w-3.5 h-3.5" />
                                Freeze
                              </button>
                            ) : acc.status === 'LOCKED' || acc.status === 'FROZEN' ? (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => void handleStatusChange(acc, 'ACTIVE', true)}
                                title="Restore Active Status"
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-emerald-300 text-emerald-800 hover:bg-emerald-50 transition-colors cursor-pointer"
                              >
                                <Unlock className="w-3.5 h-3.5" />
                                {acc.status === 'LOCKED' ? 'Unlock' : 'Unfreeze'}
                              </button>
                            ) : (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => void handleStatusChange(acc, 'ACTIVE', true)}
                                title="Reopen Account"
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-emerald-300 text-emerald-800 hover:bg-emerald-50 transition-colors cursor-pointer"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                Reopen
                              </button>
                            )}

                            {acc.status !== 'CLOSED' && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => void handleStatusChange(acc, 'CLOSED')}
                                title="Close Account"
                                className="p-1.5 rounded-md border border-slate-200 text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
                              >
                                <Ban className="w-3.5 h-3.5" />
                              </button>
                            )}

                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => setDeleteTarget(acc)}
                              title="Delete Account"
                              className="p-1.5 rounded-md border border-slate-200 text-slate-500 hover:text-red-700 hover:border-red-200 hover:bg-red-50 transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Modal: Provision Customer Account */}
      {showCreateModal && (
        <OpenAccountModal
          defaultOwnerUid={adminUid}
          defaultHolderName=""
          defaultHolderEmail={adminEmail}
          isAdminMode
          onCreated={() => {
            setShowCreateModal(false);
            setBanner({ type: 'success', text: 'New ATM account provisioned and active.' });
          }}
          onClose={() => setShowCreateModal(false)}
        />
      )}

      {/* Modal: Admin Balance Adjustment */}
      {adjustTarget && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">
                Administrative Balance Adjustment
              </h2>
              <button
                type="button"
                onClick={() => setAdjustTarget(null)}
                className="p-1 text-slate-500 hover:text-slate-900 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleAdjustSubmit} className="p-6 space-y-4">
              <div className="text-xs text-slate-600">
                {adjustTarget.holderName} ·{' '}
                <span className="font-mono tabular-nums">
                  {formatAccountNumber(adjustTarget.accountNumber, true)}
                </span>{' '}
                · Current Balance:{' '}
                <span className="font-mono tabular-nums font-semibold text-slate-900">
                  {formatCurrency(adjustTarget.balanceCents)}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-lg">
                {(['CREDIT', 'DEBIT'] as const).map((dir) => (
                  <button
                    key={dir}
                    type="button"
                    onClick={() => setAdjustDirection(dir)}
                    className={`py-2 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                      adjustDirection === dir
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600'
                    }`}
                  >
                    {dir === 'CREDIT' ? 'Credit (+)' : 'Debit (-)'}
                  </button>
                ))}
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Amount (USD)
                </label>
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  required
                  value={adjustDollars}
                  onChange={(e) => setAdjustDollars(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:border-teal-700"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Audit Reason (Recorded in Immutable Ledger)
                </label>
                <input
                  type="text"
                  required
                  maxLength={160}
                  placeholder="e.g., Wire settlement correction, fee reversal"
                  value={adjustReason}
                  onChange={(e) => setAdjustReason(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-teal-700"
                />
              </div>

              <div className="pt-2 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setAdjustTarget(null)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busyId === adjustTarget.id}
                  className="px-4 py-2 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg disabled:opacity-50 cursor-pointer"
                >
                  Commit Adjustment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Reset PIN */}
      {pinResetTarget && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">Reset Account PIN</h2>
              <button
                type="button"
                onClick={() => setPinResetTarget(null)}
                className="p-1 text-slate-500 hover:text-slate-900 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handlePinResetSubmit} className="p-6 space-y-4">
              <p className="text-xs text-slate-600">
                Assign a temporary 4-digit PIN for {pinResetTarget.holderName} (••••{' '}
                {pinResetTarget.cardLast4}). This also resets failed attempts and unlocks the card.
              </p>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  New 4-Digit PIN
                </label>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  required
                  placeholder="••••"
                  value={tempPin}
                  onChange={(e) => setTempPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  className="w-full px-3.5 py-2 text-sm font-mono tracking-[0.3em] border border-slate-300 rounded-lg focus:outline-none focus:border-teal-700"
                />
              </div>
              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setPinResetTarget(null)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 border border-slate-300 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busyId === pinResetTarget.id}
                  className="px-4 py-2 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg cursor-pointer"
                >
                  Reset &amp; Unlock
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Update Daily Limit */}
      {limitTarget && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">Update Daily ATM Limit</h2>
              <button
                type="button"
                onClick={() => setLimitTarget(null)}
                className="p-1 text-slate-500 hover:text-slate-900 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleLimitSubmit} className="p-6 space-y-4">
              <p className="text-xs text-slate-600">
                Set daily withdrawal allowance for {limitTarget.holderName} ($100 – $50,000).
              </p>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Daily Limit (USD)
                </label>
                <input
                  type="number"
                  min={100}
                  max={50000}
                  step={50}
                  required
                  value={newLimitDollars}
                  onChange={(e) => setNewLimitDollars(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg focus:outline-none focus:border-teal-700"
                />
              </div>
              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setLimitTarget(null)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 border border-slate-300 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busyId === limitTarget.id}
                  className="px-4 py-2 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg cursor-pointer"
                >
                  Save Limit
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Confirm Delete */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h2 className="text-base font-semibold text-slate-900">Delete Account Record?</h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              This permanently removes account{' '}
              <span className="font-mono font-semibold">
                {formatAccountNumber(deleteTarget.accountNumber, false)}
              </span>{' '}
              ({deleteTarget.holderName}) with balance {formatCurrency(deleteTarget.balanceCents)}.
              Past transaction audit entries are preserved.
            </p>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 text-sm font-medium text-slate-700 border border-slate-300 rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busyId === deleteTarget.id}
                onClick={() => void handleDeleteConfirm()}
                className="px-4 py-2 text-sm font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg cursor-pointer"
              >
                Delete Account
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

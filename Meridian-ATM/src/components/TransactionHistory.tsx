import { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Download,
  Eye,
  ReceiptText,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import { exportTransactionsToCsv } from '../lib/atmService';
import { formatAccountNumber, formatCurrency, formatTimestamp } from '../lib/crypto';
import type { AtmTransaction, BankAccount, TransactionType } from '../types/atm';
import { ReceiptModal } from './ReceiptModal';

interface TransactionHistoryProps {
  transactions: AtmTransaction[];
  accounts: BankAccount[];
  loading: boolean;
  isAdminLedger?: boolean;
  onGoToTerminal?: () => void;
}

type TypeFilter = 'ALL' | TransactionType;

const FILTER_OPTIONS: { id: TypeFilter; label: string }[] = [
  { id: 'ALL', label: 'All' },
  { id: 'WITHDRAWAL', label: 'Withdrawals' },
  { id: 'DEPOSIT', label: 'Deposits' },
  { id: 'BALANCE_INQUIRY', label: 'Inquiries' },
  { id: 'ADMIN_ADJUSTMENT', label: 'Adjustments' },
];

export function TransactionHistory({
  transactions,
  accounts,
  loading,
  isAdminLedger = false,
  onGoToTerminal,
}: TransactionHistoryProps) {
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('ALL');
  const [accountFilter, setAccountFilter] = useState<string>('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedReceipt, setSelectedReceipt] = useState<AtmTransaction | null>(null);

  const accountLookup = useMemo(() => {
    const map = new Map<string, BankAccount>();
    for (const acc of accounts) {
      map.set(acc.id, acc);
    }
    return map;
  }, [accounts]);

  const filtered = useMemo(() => {
    const needle = searchTerm.trim().toLowerCase();
    return transactions.filter((tx) => {
      if (typeFilter !== 'ALL' && tx.type !== typeFilter) return false;
      if (accountFilter !== 'ALL' && tx.accountId !== accountFilter) return false;
      if (needle) {
        const holder = accountLookup.get(tx.accountId)?.holderName.toLowerCase() ?? '';
        const matches =
          tx.referenceCode.toLowerCase().includes(needle) ||
          tx.accountNumber.includes(needle) ||
          tx.memo.toLowerCase().includes(needle) ||
          holder.includes(needle);
        if (!matches) return false;
      }
      return true;
    });
  }, [transactions, typeFilter, accountFilter, searchTerm, accountLookup]);

  const totals = useMemo(() => {
    let deposited = 0;
    let withdrawn = 0;
    for (const tx of filtered) {
      if (tx.type === 'DEPOSIT') {
        deposited += tx.amountCents;
      } else if (tx.type === 'WITHDRAWAL') {
        withdrawn += tx.amountCents;
      } else if (tx.type === 'ADMIN_ADJUSTMENT') {
        if (tx.balanceAfterCents >= tx.balanceBeforeCents) {
          deposited += tx.amountCents;
        } else {
          withdrawn += tx.amountCents;
        }
      }
    }
    return {
      deposited,
      withdrawn,
      net: deposited - withdrawn,
      count: filtered.length,
    };
  }, [filtered]);

  return (
    <div className="space-y-6">
      {!isAdminLedger && (
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-slate-500">
              Account Statements · Immutable Audit Trail
            </p>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 mt-1">
              Transaction History
            </h1>
          </div>
          <button
            type="button"
            disabled={filtered.length === 0}
            onClick={() =>
              exportTransactionsToCsv(
                filtered,
                `meridian-statement-${new Date().toISOString().slice(0, 10)}.csv`
              )
            }
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Export CSV
          </button>
        </div>
      )}

      {/* Summary Metrics Strip */}
      <div className="bg-white border border-slate-200 rounded-xl grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 divide-x divide-slate-200">
        <div className="p-5">
          <div className="text-xs text-slate-500">Total Credits</div>
          <div className="font-mono tabular-nums text-xl font-bold text-emerald-700 mt-1">
            +{formatCurrency(totals.deposited)}
          </div>
        </div>
        <div className="p-5">
          <div className="text-xs text-slate-500">Total Debits</div>
          <div className="font-mono tabular-nums text-xl font-bold text-red-700 mt-1">
            -{formatCurrency(totals.withdrawn)}
          </div>
        </div>
        <div className="p-5">
          <div className="text-xs text-slate-500">Net Cash Flow</div>
          <div className="font-mono tabular-nums text-xl font-bold text-slate-900 mt-1">
            {totals.net >= 0 ? '+' : ''}
            {formatCurrency(totals.net)}
          </div>
        </div>
        <div className="p-5">
          <div className="text-xs text-slate-500">Ledger Entries</div>
          <div className="font-mono tabular-nums text-xl font-bold text-slate-900 mt-1">
            {totals.count.toLocaleString()}
          </div>
        </div>
      </div>

      {/* Filters & Data Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
          {/* Segmented Filter Control */}
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto">
            {FILTER_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setTypeFilter(opt.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  typeFilter === opt.id
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3 flex-1 sm:flex-initial justify-end">
            {accounts.length > 1 && (
              <select
                aria-label="Filter by account"
                value={accountFilter}
                onChange={(e) => setAccountFilter(e.target.value)}
                className="px-3 py-2 text-xs font-medium border border-slate-300 rounded-lg bg-white text-slate-700 focus:outline-none focus:border-teal-700"
              >
                <option value="ALL">All Accounts ({accounts.length})</option>
                {accounts.map((acc) => (
                  <option key={acc.id} value={acc.id}>
                    {acc.holderName} · •••• {acc.cardLast4}
                  </option>
                ))}
              </select>
            )}

            <div className="relative min-w-[220px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                placeholder="Search reference, memo..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-xs border border-slate-300 rounded-lg bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-teal-700"
              />
            </div>

            {isAdminLedger && (
              <button
                type="button"
                disabled={filtered.length === 0}
                onClick={() =>
                  exportTransactionsToCsv(
                    filtered,
                    `meridian-audit-ledger-${new Date().toISOString().slice(0, 10)}.csv`
                  )
                }
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Export CSV
              </button>
            )}
          </div>
        </div>

        {/* Loading Skeleton */}
        {loading ? (
          <div className="p-6 space-y-3">
            {[0, 1, 2, 3, 4].map((i) => (
              <div key={i} className="h-10 bg-slate-100 rounded animate-pulse" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-14 px-6 text-center">
            <ReceiptText className="w-9 h-9 text-slate-300 mx-auto mb-3" />
            <h2 className="text-sm font-semibold text-slate-900">No matching transactions</h2>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
              {transactions.length === 0
                ? 'Your withdrawals, deposits, and balance inquiries will appear here as an immutable ledger.'
                : 'Try adjusting your type filter or search term to see more ledger entries.'}
            </p>
            {transactions.length === 0 && onGoToTerminal && (
              <button
                type="button"
                onClick={onGoToTerminal}
                className="mt-4 px-4 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors cursor-pointer"
              >
                Go to ATM Terminal
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-semibold text-slate-500">
                  <th className="py-3 px-4">Timestamp</th>
                  <th className="py-3 px-4">Reference</th>
                  <th className="py-3 px-4">Account</th>
                  <th className="py-3 px-4">Operation</th>
                  <th className="py-3 px-4">Details</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                  <th className="py-3 px-4 text-right">Balance After</th>
                  <th className="py-3 px-4 text-right">Receipt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {filtered.map((tx) => {
                  const isDebit =
                    tx.type === 'WITHDRAWAL' ||
                    (tx.type === 'ADMIN_ADJUSTMENT' &&
                      tx.balanceAfterCents < tx.balanceBeforeCents);
                  const holder = accountLookup.get(tx.accountId)?.holderName;

                  return (
                    <tr
                      key={tx.id}
                      className="hover:bg-slate-50/80 transition-colors"
                    >
                      <td className="py-3 px-4 font-mono tabular-nums text-slate-600 whitespace-nowrap">
                        {formatTimestamp(tx.createdAt)}
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums font-medium text-slate-900 whitespace-nowrap">
                        {tx.referenceCode}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <div className="font-mono tabular-nums text-slate-800">
                          {formatAccountNumber(tx.accountNumber, true)}
                        </div>
                        {isAdminLedger && holder && (
                          <div className="text-[11px] text-slate-500">{holder}</div>
                        )}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        {tx.type === 'DEPOSIT' && (
                          <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700">
                            <ArrowDownLeft className="w-3.5 h-3.5" />
                            Deposit
                          </span>
                        )}
                        {tx.type === 'WITHDRAWAL' && (
                          <span className="inline-flex items-center gap-1.5 font-medium text-red-700">
                            <ArrowUpRight className="w-3.5 h-3.5" />
                            Withdrawal
                          </span>
                        )}
                        {tx.type === 'BALANCE_INQUIRY' && (
                          <span className="inline-flex items-center gap-1.5 font-medium text-slate-600">
                            <Eye className="w-3.5 h-3.5" />
                            Balance Inquiry
                          </span>
                        )}
                        {tx.type === 'ADMIN_ADJUSTMENT' && (
                          <span className="inline-flex items-center gap-1.5 font-medium text-amber-700">
                            <SlidersHorizontal className="w-3.5 h-3.5" />
                            Admin Adjustment
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-slate-600 max-w-[260px] truncate">
                        {tx.memo}
                      </td>
                      <td
                        className={`py-3 px-4 text-right font-mono tabular-nums font-semibold whitespace-nowrap ${
                          tx.type === 'BALANCE_INQUIRY'
                            ? 'text-slate-500'
                            : isDebit
                              ? 'text-red-700'
                              : 'text-emerald-700'
                        }`}
                      >
                        {tx.type === 'BALANCE_INQUIRY'
                          ? formatCurrency(0)
                          : `${isDebit ? '-' : '+'}${formatCurrency(tx.amountCents)}`}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-900 whitespace-nowrap">
                        {formatCurrency(tx.balanceAfterCents)}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setSelectedReceipt(tx)}
                          className="text-xs font-medium text-teal-700 hover:text-teal-900 transition-colors cursor-pointer"
                        >
                          View
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {selectedReceipt && (
        <ReceiptModal
          transaction={selectedReceipt}
          holderName={accountLookup.get(selectedReceipt.accountId)?.holderName}
          onClose={() => setSelectedReceipt(null)}
        />
      )}
    </div>
  );
}

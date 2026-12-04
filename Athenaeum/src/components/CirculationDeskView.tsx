import { useMemo, useState } from 'react';
import { CalendarClock, Loader2, Search, X } from 'lucide-react';
import {
  calculateAccruedFine,
  formatCurrency,
  formatShortDate,
  getDaysOverdue,
  Loan,
} from '../types/library';

interface CirculationDeskViewProps {
  loans: Loan[];
  loading: boolean;
  canListAllRecords: boolean;
  onAdminReturnLoan: (loan: Loan) => Promise<void>;
  onSettleFine: (loan: Loan) => Promise<void>;
  onAdjustDueDate: (loanId: string, newDueDate: Date) => Promise<void>;
}

type DeskFilter = 'all' | 'active' | 'overdue' | 'fines' | 'returned';

export function CirculationDeskView({
  loans,
  loading,
  canListAllRecords,
  onAdminReturnLoan,
  onSettleFine,
  onAdjustDueDate,
}: CirculationDeskViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [filter, setFilter] = useState<DeskFilter>('all');
  const [busyLoanId, setBusyLoanId] = useState<string | null>(null);
  const [adjustingLoan, setAdjustingLoan] = useState<Loan | null>(null);
  const [dateInput, setDateInput] = useState('');

  const metrics = useMemo(() => {
    let active = 0;
    let overdue = 0;
    let unpaidFines = 0;
    let settledFines = 0;

    for (const loan of loans) {
      const fine = calculateAccruedFine(loan);
      if (loan.status === 'issued') {
        active += 1;
        if (getDaysOverdue(loan.dueDate) > 0) overdue += 1;
      }
      if (fine > 0) {
        if (loan.finePaid) settledFines += fine;
        else unpaidFines += fine;
      }
    }

    return { active, overdue, unpaidFines, settledFines };
  }, [loans]);

  const filteredLoans = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return loans.filter((loan) => {
      const isOverdue =
        loan.status === 'issued' && getDaysOverdue(loan.dueDate) > 0;
      const fine = calculateAccruedFine(loan);

      if (filter === 'active' && loan.status !== 'issued') return false;
      if (filter === 'overdue' && !isOverdue) return false;
      if (filter === 'fines' && !(fine > 0 && !loan.finePaid)) return false;
      if (filter === 'returned' && loan.status !== 'returned') return false;

      if (!q) return true;
      return (
        loan.bookTitle.toLowerCase().includes(q) ||
        loan.bookAuthor.toLowerCase().includes(q) ||
        loan.bookIsbn.toLowerCase().includes(q) ||
        loan.borrowerName.toLowerCase().includes(q)
      );
    });
  }, [loans, searchQuery, filter]);

  const openAdjustModal = (loan: Loan) => {
    const base = loan.dueDate ? loan.dueDate.toDate() : new Date();
    const yyyy = base.getFullYear();
    const mm = String(base.getMonth() + 1).padStart(2, '0');
    const dd = String(base.getDate()).padStart(2, '0');
    setDateInput(`${yyyy}-${mm}-${dd}`);
    setAdjustingLoan(loan);
  };

  const handleSaveDueDate = async (targetDate: Date) => {
    if (!adjustingLoan) return;
    setBusyLoanId(adjustingLoan.id);
    try {
      await onAdjustDueDate(adjustingLoan.id, targetDate);
      setAdjustingLoan(null);
    } finally {
      setBusyLoanId(null);
    }
  };

  if (!canListAllRecords) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-2">
        <h2 className="text-base font-semibold text-slate-900">
          Head Librarian access required
        </h2>
        <p className="text-sm text-slate-600 max-w-md mx-auto">
          Library-wide circulation logs are restricted to the primary library
          administrator account to protect borrower records.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-slate-200 rounded-xl divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
        <div className="p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500">Active Loans</p>
          <p className="mt-1 text-2xl font-semibold text-slate-900 font-mono tabular-nums">
            {metrics.active}
          </p>
        </div>
        <div className="p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500">Overdue Items</p>
          <p
            className={`mt-1 text-2xl font-semibold font-mono tabular-nums ${
              metrics.overdue > 0 ? 'text-red-700' : 'text-slate-900'
            }`}
          >
            {metrics.overdue}
          </p>
        </div>
        <div className="p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500">
            Uncollected Fines
          </p>
          <p
            className={`mt-1 text-2xl font-semibold font-mono tabular-nums ${
              metrics.unpaidFines > 0 ? 'text-red-700' : 'text-slate-900'
            }`}
          >
            {formatCurrency(metrics.unpaidFines)}
          </p>
        </div>
        <div className="p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500">Collected Fines</p>
          <p className="mt-1 text-2xl font-semibold text-emerald-700 font-mono tabular-nums">
            {formatCurrency(metrics.settledFines)}
          </p>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by borrower, book title, or ISBN..."
            aria-label="Search circulation ledger"
            className="w-full pl-10 pr-4 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15"
          />
        </div>

        <div
          className="inline-flex flex-wrap items-center p-1 bg-slate-100 rounded-lg"
          role="group"
          aria-label="Filter circulation records"
        >
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'active', label: 'Active' },
              { id: 'overdue', label: 'Overdue' },
              { id: 'fines', label: 'Unpaid Fines' },
              { id: 'returned', label: 'Returned' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setFilter(item.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                filter === item.id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3 animate-pulse">
          {Array.from({ length: 5 }).map((_, idx) => (
            <div key={idx} className="h-11 bg-slate-100 rounded-lg" />
          ))}
        </div>
      ) : filteredLoans.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-1">
          <p className="text-base font-semibold text-slate-900">
            No circulation records match this filter
          </p>
          <p className="text-sm text-slate-500">
            Issued and returned library loans will appear here automatically.
          </p>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4">Borrower</th>
                  <th className="py-3 px-4">Book</th>
                  <th className="py-3 px-4">Issued / Due</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Fine</th>
                  <th className="py-3 px-4 text-right">Desk Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredLoans.map((loan) => {
                  const overdueDays =
                    loan.status === 'issued' ? getDaysOverdue(loan.dueDate) : 0;
                  const fine = calculateAccruedFine(loan);
                  const isBusy = busyLoanId === loan.id;

                  return (
                    <tr
                      key={loan.id}
                      className="hover:bg-slate-50/70 transition-colors"
                    >
                      <td className="py-3 px-4 whitespace-nowrap">
                        <p className="font-medium text-slate-900">
                          {loan.borrowerName}
                        </p>
                        <p className="text-[11px] font-mono text-slate-400">
                          {loan.userId.slice(0, 10)}
                        </p>
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-medium text-slate-900 max-w-[240px] truncate">
                          {loan.bookTitle}
                        </p>
                        <p className="text-xs text-slate-500 max-w-[240px] truncate">
                          {loan.bookAuthor} ·{' '}
                          <span className="font-mono">{loan.bookIsbn}</span>
                        </p>
                      </td>
                      <td className="py-3 px-4 font-mono text-xs tabular-nums whitespace-nowrap">
                        <p className="text-slate-500">
                          Out {formatShortDate(loan.issuedAt)}
                        </p>
                        <p
                          className={
                            overdueDays > 0
                              ? 'text-red-700 font-medium'
                              : 'text-slate-900'
                          }
                        >
                          Due {formatShortDate(loan.dueDate)}
                        </p>
                      </td>
                      <td className="py-3 px-4 text-xs whitespace-nowrap">
                        {loan.status === 'returned' ? (
                          <span className="text-slate-600">
                            Returned {formatShortDate(loan.returnedAt)}
                          </span>
                        ) : overdueDays > 0 ? (
                          <span className="text-red-700 font-medium">
                            Overdue · {overdueDays}d late
                          </span>
                        ) : (
                          <span className="text-emerald-700 font-medium">
                            Active Loan
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs tabular-nums whitespace-nowrap">
                        {fine > 0 ? (
                          <span
                            className={
                              loan.finePaid
                                ? 'text-emerald-700'
                                : 'text-red-700 font-medium'
                            }
                          >
                            {formatCurrency(fine)}
                            {loan.finePaid ? ' Paid' : ' Due'}
                          </span>
                        ) : (
                          <span className="text-slate-400">$0.00</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          {loan.status === 'issued' && (
                            <>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => openAdjustModal(loan)}
                                className="px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap cursor-pointer"
                              >
                                Due Date
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={async () => {
                                  setBusyLoanId(loan.id);
                                  try {
                                    await onAdminReturnLoan(loan);
                                  } finally {
                                    setBusyLoanId(null);
                                  }
                                }}
                                className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-md transition-colors disabled:opacity-60 whitespace-nowrap cursor-pointer"
                              >
                                {isBusy && (
                                  <Loader2 className="w-3 h-3 animate-spin" />
                                )}
                                <span>Mark Returned</span>
                              </button>
                            </>
                          )}
                          {fine > 0 && !loan.finePaid && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={async () => {
                                setBusyLoanId(loan.id);
                                try {
                                  await onSettleFine(loan);
                                } finally {
                                  setBusyLoanId(null);
                                }
                              }}
                              className="px-2.5 py-1.5 text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 rounded-md transition-colors whitespace-nowrap cursor-pointer"
                            >
                              Settle Fine
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {adjustingLoan && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="due-date-modal-title"
        >
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CalendarClock className="w-4 h-4 text-[#1D4ED8]" />
                <h3
                  id="due-date-modal-title"
                  className="text-base font-semibold text-slate-900"
                >
                  Adjust Return Due Date
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setAdjustingLoan(null)}
                aria-label="Close modal"
                className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <p className="text-sm font-medium text-slate-900">
                  {adjustingLoan.bookTitle}
                </p>
                <p className="text-xs text-slate-500">
                  Borrower: {adjustingLoan.borrowerName}
                </p>
              </div>

              <div>
                <label
                  htmlFor="due-date-input"
                  className="block text-xs font-medium text-slate-700 mb-1.5"
                >
                  New Due Date
                </label>
                <input
                  id="due-date-input"
                  type="date"
                  value={dateInput}
                  onChange={(e) => setDateInput(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-[#1D4ED8]"
                />
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const base = adjustingLoan.dueDate
                      ? adjustingLoan.dueDate.toDate()
                      : new Date();
                    const next = new Date(
                      base.getTime() + 7 * 24 * 60 * 60 * 1000
                    );
                    void handleSaveDueDate(next);
                  }}
                  className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap cursor-pointer"
                >
                  Extend +7 Days
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const past = new Date(Date.now() - 4 * 24 * 60 * 60 * 1000);
                    void handleSaveDueDate(past);
                  }}
                  className="px-3 py-1.5 text-xs font-medium text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-md transition-colors whitespace-nowrap cursor-pointer"
                >
                  Simulate 4 Days Overdue
                </button>
              </div>

              <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setAdjustingLoan(null)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={!dateInput || busyLoanId === adjustingLoan.id}
                  onClick={() => {
                    const parsed = new Date(`${dateInput}T23:59:59`);
                    if (!Number.isNaN(parsed.getTime())) {
                      void handleSaveDueDate(parsed);
                    }
                  }}
                  className="px-4 py-2 text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg disabled:opacity-60 cursor-pointer"
                >
                  Save Due Date
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

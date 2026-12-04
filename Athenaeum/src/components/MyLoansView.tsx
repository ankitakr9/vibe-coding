import { useMemo, useState } from 'react';
import { BookCheck, Loader2 } from 'lucide-react';
import {
  Book,
  calculateAccruedFine,
  formatCurrency,
  formatShortDate,
  getDaysOverdue,
  getDaysRemaining,
  Loan,
} from '../types/library';

interface MyLoansViewProps {
  loans: Loan[];
  booksById: Map<string, Book>;
  loading: boolean;
  onReturnLoan: (loan: Loan) => Promise<void>;
  onBrowseCatalog: () => void;
}

type LoanTab = 'active' | 'returned' | 'all';

export function MyLoansView({
  loans,
  booksById,
  loading,
  onReturnLoan,
  onBrowseCatalog,
}: MyLoansViewProps) {
  const [tab, setTab] = useState<LoanTab>('active');
  const [returningId, setReturningId] = useState<string | null>(null);

  const summary = useMemo(() => {
    let activeCount = 0;
    let overdueCount = 0;
    let unpaidFines = 0;
    let returnedCount = 0;

    for (const loan of loans) {
      const fine = calculateAccruedFine(loan);
      if (loan.status === 'issued') {
        activeCount += 1;
        if (getDaysOverdue(loan.dueDate) > 0) {
          overdueCount += 1;
        }
        if (!loan.finePaid) {
          unpaidFines += fine;
        }
      } else {
        returnedCount += 1;
        if (!loan.finePaid && fine > 0) {
          unpaidFines += fine;
        }
      }
    }

    return { activeCount, overdueCount, unpaidFines, returnedCount };
  }, [loans]);

  const visibleLoans = useMemo(() => {
    if (tab === 'active') return loans.filter((l) => l.status === 'issued');
    if (tab === 'returned') return loans.filter((l) => l.status === 'returned');
    return loans;
  }, [loans, tab]);

  const handleReturn = async (loan: Loan) => {
    setReturningId(loan.id);
    try {
      await onReturnLoan(loan);
    } finally {
      setReturningId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-slate-200 rounded-xl divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
        <div className="p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500">Active Loans</p>
          <p className="mt-1 text-2xl font-semibold text-slate-900 font-mono tabular-nums">
            {summary.activeCount}
          </p>
        </div>
        <div className="p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500">Overdue Books</p>
          <p
            className={`mt-1 text-2xl font-semibold font-mono tabular-nums ${
              summary.overdueCount > 0 ? 'text-red-700' : 'text-slate-900'
            }`}
          >
            {summary.overdueCount}
          </p>
        </div>
        <div className="p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500">Unpaid Fines</p>
          <p
            className={`mt-1 text-2xl font-semibold font-mono tabular-nums ${
              summary.unpaidFines > 0 ? 'text-red-700' : 'text-emerald-700'
            }`}
          >
            {formatCurrency(summary.unpaidFines)}
          </p>
        </div>
        <div className="p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500">Returned History</p>
          <p className="mt-1 text-2xl font-semibold text-slate-900 font-mono tabular-nums">
            {summary.returnedCount}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          className="inline-flex items-center p-1 bg-slate-100 rounded-lg"
          role="group"
          aria-label="Filter my loans"
        >
          {(
            [
              { id: 'active', label: `Active (${summary.activeCount})` },
              { id: 'returned', label: `Returned (${summary.returnedCount})` },
              { id: 'all', label: `All (${loans.length})` },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                tab === item.id
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <p className="text-xs text-slate-500">
          Standard overdue rate: <span className="font-mono">$1.50</span> per
          day past due date.
        </p>
      </div>

      {loading ? (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3 animate-pulse">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div key={idx} className="h-11 bg-slate-100 rounded-lg" />
          ))}
        </div>
      ) : visibleLoans.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-3">
          <BookCheck className="w-8 h-8 text-slate-400 mx-auto" />
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-slate-900">
              {tab === 'active'
                ? 'No active books checked out'
                : 'No circulation records in this view'}
            </h2>
            <p className="text-sm text-slate-500 max-w-md mx-auto">
              Browse the library catalog to search by title or author and issue
              available volumes.
            </p>
          </div>
          <button
            type="button"
            onClick={onBrowseCatalog}
            className="px-4 py-2 text-xs font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            Browse Catalog
          </button>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4">Book</th>
                  <th className="py-3 px-4">Issued</th>
                  <th className="py-3 px-4">Due Date</th>
                  <th className="py-3 px-4">Returned</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Fine</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {visibleLoans.map((loan) => {
                  const overdueDays =
                    loan.status === 'issued' ? getDaysOverdue(loan.dueDate) : 0;
                  const daysRemaining =
                    loan.status === 'issued'
                      ? getDaysRemaining(loan.dueDate)
                      : 0;
                  const fine = calculateAccruedFine(loan);
                  const isReturning = returningId === loan.id;
                  const shelf = booksById.get(loan.bookId)?.shelfLocation;

                  let statusText = 'Returned';
                  let statusColor = 'text-slate-600';
                  if (loan.status === 'issued') {
                    if (overdueDays > 0) {
                      statusText = `Overdue by ${overdueDays}d`;
                      statusColor = 'text-red-700 font-medium';
                    } else if (daysRemaining <= 3) {
                      statusText = `Due in ${Math.max(0, daysRemaining)}d`;
                      statusColor = 'text-amber-700 font-medium';
                    } else {
                      statusText = `On time · ${daysRemaining}d left`;
                      statusColor = 'text-emerald-700 font-medium';
                    }
                  }

                  return (
                    <tr
                      key={loan.id}
                      className="hover:bg-slate-50/70 transition-colors"
                    >
                      <td className="py-3 px-4">
                        <div className="min-w-[200px]">
                          <p className="font-medium text-slate-900">
                            {loan.bookTitle}
                          </p>
                          <p className="text-xs text-slate-500">
                            {loan.bookAuthor}
                            {shelf ? ` · Shelf ${shelf}` : ''}
                          </p>
                        </div>
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {formatShortDate(loan.issuedAt)}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-slate-900 tabular-nums whitespace-nowrap">
                        {formatShortDate(loan.dueDate)}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap">
                        {formatShortDate(loan.returnedAt)}
                      </td>
                      <td className="py-3 px-4 text-xs whitespace-nowrap">
                        <span className={statusColor}>{statusText}</span>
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
                            {loan.finePaid ? ' (Paid)' : ' (Due)'}
                          </span>
                        ) : (
                          <span className="text-slate-400">$0.00</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        {loan.status === 'issued' ? (
                          <button
                            type="button"
                            disabled={isReturning}
                            onClick={() => handleReturn(loan)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-md transition-colors disabled:opacity-60 whitespace-nowrap cursor-pointer"
                          >
                            {isReturning && (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            )}
                            <span>Return Book</span>
                          </button>
                        ) : (
                          <span className="text-xs text-slate-400">
                            Completed
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

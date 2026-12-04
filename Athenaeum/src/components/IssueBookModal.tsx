import { useState } from 'react';
import { Calendar, Loader2, X } from 'lucide-react';
import {
  Book,
  DEFAULT_FINE_RATE_PER_DAY,
  formatCurrency,
} from '../types/library';
import { BookCover } from './BookCover';

interface IssueBookModalProps {
  book: Book | null;
  onClose: () => void;
  onConfirmIssue: (book: Book, durationDays: number) => Promise<void>;
}

const LOAN_DURATIONS = [7, 14, 21] as const;

export function IssueBookModal({
  book,
  onClose,
  onConfirmIssue,
}: IssueBookModalProps) {
  const [durationDays, setDurationDays] = useState<number>(14);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!book) return null;

  const dueDatePreview = new Date(
    Date.now() + durationDays * 24 * 60 * 60 * 1000
  );
  const formattedDue = new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
    month: 'short',
    day: '2-digit',
    year: 'numeric',
  }).format(dueDatePreview);

  const handleConfirm = async () => {
    setError(null);
    setSubmitting(true);
    try {
      await onConfirmIssue(book, durationDays);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to issue book.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="issue-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-md overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <h2
            id="issue-modal-title"
            className="text-lg font-semibold text-slate-900"
          >
            Issue Book
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {error && (
            <div
              role="alert"
              className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-4 py-3"
            >
              {error}
            </div>
          )}

          <div className="flex items-start gap-4">
            <BookCover book={book} size="md" />
            <div className="min-w-0 space-y-1">
              <h3 className="text-base font-semibold text-slate-900 leading-snug">
                {book.title}
              </h3>
              <p className="text-sm text-slate-600">{book.author}</p>
              <p className="text-xs font-mono text-slate-500 tabular-nums">
                ISBN {book.isbn} · {book.shelfLocation}
              </p>
              <p className="text-xs font-medium text-emerald-700 pt-1 tabular-nums">
                {book.availableCopies} of {book.totalCopies} copies on shelf
              </p>
            </div>
          </div>

          <div className="space-y-2">
            <span className="block text-xs font-medium text-slate-700">
              Loan Period
            </span>
            <div className="grid grid-cols-3 gap-2 p-1 bg-slate-100 rounded-lg">
              {LOAN_DURATIONS.map((days) => (
                <button
                  key={days}
                  type="button"
                  onClick={() => setDurationDays(days)}
                  className={`py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    durationDays === days
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {days} Days
                </button>
              ))}
            </div>
          </div>

          <div className="border-t border-b border-slate-200 py-3.5 space-y-2 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-slate-600 inline-flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-slate-400" />
                Return Due Date
              </span>
              <span className="font-mono text-xs font-medium text-slate-900 tabular-nums">
                {formattedDue}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-600">Overdue Fine Policy</span>
              <span className="font-mono text-xs text-slate-700 tabular-nums">
                {formatCurrency(DEFAULT_FINE_RATE_PER_DAY)} / day late
              </span>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              disabled={submitting || book.availableCopies <= 0}
              className="inline-flex items-center gap-2 px-5 py-2 text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors disabled:opacity-60 whitespace-nowrap cursor-pointer"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>Confirm Issue</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

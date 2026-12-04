import React, { useEffect, useState } from 'react';
import { Loader2, X } from 'lucide-react';
import {
  BOOK_CATEGORIES,
  Book,
  BookCategory,
  BookFormInput,
  COVER_KEYS,
  CoverKey,
  FIELD_LIMITS,
} from '../types/library';
import { validateBookInput } from '../lib/libraryService';
import { BookCover } from './BookCover';

interface BookFormModalProps {
  isOpen: boolean;
  editingBook: Book | null;
  onClose: () => void;
  onSubmit: (input: BookFormInput) => Promise<void>;
}

const COVER_LABELS: Record<CoverKey, string> = {
  algorithms: 'Cobalt Linen (CS)',
  architecture: 'Graphite Monograph',
  literature: 'Emerald Buckram',
  science: 'Indigo Orbital',
  typographic: 'Swiss Typographic',
};

const EMPTY_FORM: BookFormInput = {
  title: '',
  author: '',
  isbn: '',
  category: 'Software Engineering',
  publishedYear: new Date().getFullYear(),
  shelfLocation: 'QA-76.73',
  totalCopies: 3,
  summary: '',
  coverKey: 'algorithms',
};

export function BookFormModal({
  isOpen,
  editingBook,
  onClose,
  onSubmit,
}: BookFormModalProps) {
  const [form, setForm] = useState<BookFormInput>(EMPTY_FORM);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      if (editingBook) {
        setForm({
          title: editingBook.title,
          author: editingBook.author,
          isbn: editingBook.isbn,
          category: editingBook.category,
          publishedYear: editingBook.publishedYear,
          shelfLocation: editingBook.shelfLocation,
          totalCopies: editingBook.totalCopies,
          summary: editingBook.summary,
          coverKey: editingBook.coverKey,
        });
      } else {
        setForm(EMPTY_FORM);
      }
      setError(null);
    }
  }, [isOpen, editingBook]);

  if (!isOpen) return null;

  const checkedOutCount = editingBook
    ? editingBook.totalCopies - editingBook.availableCopies
    : 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationErr = validateBookInput(form);
    if (validationErr) {
      setError(validationErr);
      return;
    }
    if (editingBook && form.totalCopies < checkedOutCount) {
      setError(
        `Total copies cannot be lower than the ${checkedOutCount} copies currently issued.`
      );
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      await onSubmit(form);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save book record.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="book-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-2xl overflow-hidden my-auto">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <h2
              id="book-modal-title"
              className="text-lg font-semibold text-slate-900"
            >
              {editingBook ? 'Edit Book Record' : 'Add New Book to Catalog'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              All fields are validated against catalog schema constraints.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {error && (
            <div
              role="alert"
              className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-4 py-3"
            >
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-start">
            <div className="sm:col-span-9 space-y-4">
              <div>
                <label
                  htmlFor="book-title"
                  className="block text-xs font-medium text-slate-700 mb-1.5"
                >
                  Book Title
                </label>
                <input
                  id="book-title"
                  type="text"
                  required
                  maxLength={FIELD_LIMITS.titleMax}
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="e.g., Spring Boot in Action"
                  className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15"
                />
              </div>

              <div>
                <label
                  htmlFor="book-author"
                  className="block text-xs font-medium text-slate-700 mb-1.5"
                >
                  Author
                </label>
                <input
                  id="book-author"
                  type="text"
                  required
                  maxLength={FIELD_LIMITS.authorMax}
                  value={form.author}
                  onChange={(e) => setForm({ ...form, author: e.target.value })}
                  placeholder="e.g., Craig Walls"
                  className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15"
                />
              </div>
            </div>

            <div className="sm:col-span-3 flex flex-col items-center gap-2 pt-1">
              <BookCover
                book={{
                  title: form.title || 'Untitled Volume',
                  author: form.author || 'Author',
                  coverKey: form.coverKey,
                  category: form.category,
                  shelfLocation: form.shelfLocation || 'QA-01',
                }}
                size="md"
              />
              <span className="text-[11px] text-slate-500">Cover Preview</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label
                htmlFor="book-isbn"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                ISBN-10 / ISBN-13
              </label>
              <input
                id="book-isbn"
                type="text"
                required
                minLength={FIELD_LIMITS.isbnMin}
                maxLength={FIELD_LIMITS.isbnMax}
                value={form.isbn}
                onChange={(e) => setForm({ ...form, isbn: e.target.value })}
                placeholder="978-0132350884"
                className="w-full px-3.5 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15"
              />
            </div>

            <div>
              <label
                htmlFor="book-shelf"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                Shelf Call Number
              </label>
              <input
                id="book-shelf"
                type="text"
                required
                maxLength={FIELD_LIMITS.shelfMax}
                value={form.shelfLocation}
                onChange={(e) =>
                  setForm({
                    ...form,
                    shelfLocation: e.target.value.toUpperCase(),
                  })
                }
                placeholder="QA-76.73-W35"
                className="w-full px-3.5 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15"
              />
            </div>

            <div>
              <label
                htmlFor="book-year"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                Published Year
              </label>
              <input
                id="book-year"
                type="number"
                required
                min={FIELD_LIMITS.minYear}
                max={FIELD_LIMITS.maxYear}
                value={form.publishedYear}
                onChange={(e) =>
                  setForm({
                    ...form,
                    publishedYear: parseInt(e.target.value, 10) || 2024,
                  })
                }
                className="w-full px-3.5 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label
                htmlFor="book-category"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                Subject Category
              </label>
              <select
                id="book-category"
                value={form.category}
                onChange={(e) =>
                  setForm({ ...form, category: e.target.value as BookCategory })
                }
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15"
              >
                {BOOK_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="book-copies"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                Total Copies{' '}
                {checkedOutCount > 0 ? `(Min ${checkedOutCount} issued)` : ''}
              </label>
              <input
                id="book-copies"
                type="number"
                required
                min={Math.max(FIELD_LIMITS.minCopies, checkedOutCount)}
                max={FIELD_LIMITS.maxCopies}
                value={form.totalCopies}
                onChange={(e) =>
                  setForm({
                    ...form,
                    totalCopies: parseInt(e.target.value, 10) || 1,
                  })
                }
                className="w-full px-3.5 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15"
              />
            </div>

            <div>
              <label
                htmlFor="book-cover"
                className="block text-xs font-medium text-slate-700 mb-1.5"
              >
                Cover Style
              </label>
              <select
                id="book-cover"
                value={form.coverKey}
                onChange={(e) =>
                  setForm({ ...form, coverKey: e.target.value as CoverKey })
                }
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15"
              >
                {COVER_KEYS.map((key) => (
                  <option key={key} value={key}>
                    {COVER_LABELS[key]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="book-summary"
                className="text-xs font-medium text-slate-700"
              >
                Catalog Abstract
              </label>
              <span className="text-[11px] font-mono tabular-nums text-slate-400">
                {form.summary.length}/{FIELD_LIMITS.summaryMax}
              </span>
            </div>
            <textarea
              id="book-summary"
              rows={3}
              maxLength={FIELD_LIMITS.summaryMax}
              value={form.summary}
              onChange={(e) => setForm({ ...form, summary: e.target.value })}
              placeholder="Concise description of scope, edition notes, or key topics."
              className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15 resize-none"
            />
          </div>

          <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-5 py-2 text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors disabled:opacity-60 whitespace-nowrap cursor-pointer"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>{editingBook ? 'Save Changes' : 'Add Book'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

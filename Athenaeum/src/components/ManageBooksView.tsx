import { useMemo, useState } from 'react';
import { Loader2, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { Book } from '../types/library';
import { BookCover } from './BookCover';

interface ManageBooksViewProps {
  books: Book[];
  loading: boolean;
  onAddClick: () => void;
  onEditClick: (book: Book) => void;
  onDeleteBook: (book: Book) => Promise<void>;
  onSeedCatalog: () => Promise<void>;
}

export function ManageBooksView({
  books,
  loading,
  onAddClick,
  onEditClick,
  onDeleteBook,
  onSeedCatalog,
}: ManageBooksViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [confirmDeleteBook, setConfirmDeleteBook] = useState<Book | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const filteredBooks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return books;
    return books.filter(
      (b) =>
        b.title.toLowerCase().includes(q) ||
        b.author.toLowerCase().includes(q) ||
        b.isbn.toLowerCase().includes(q) ||
        b.shelfLocation.toLowerCase().includes(q)
    );
  }, [books, searchQuery]);

  const handleConfirmDelete = async () => {
    if (!confirmDeleteBook) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await onDeleteBook(confirmDeleteBook);
      setConfirmDeleteBook(null);
    } catch (err) {
      setDeleteError(
        err instanceof Error ? err.message : 'Unable to delete book.'
      );
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter catalog inventory by title, author, or ISBN..."
            aria-label="Filter catalog inventory"
            className="w-full pl-10 pr-4 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15"
          />
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {books.length === 0 && (
            <button
              type="button"
              disabled={seeding}
              onClick={async () => {
                setSeeding(true);
                try {
                  await onSeedCatalog();
                } finally {
                  setSeeding(false);
                }
              }}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              {seeding && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>Load Starter Books</span>
            </button>
          )}
          <button
            type="button"
            onClick={onAddClick}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Book</span>
          </button>
        </div>
      </div>

      {loading ? (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3 animate-pulse">
          {Array.from({ length: 5 }).map((_, idx) => (
            <div key={idx} className="h-12 bg-slate-100 rounded-lg" />
          ))}
        </div>
      ) : filteredBooks.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-3">
          <p className="text-base font-semibold text-slate-900">
            {books.length === 0
              ? 'No books in inventory'
              : 'No books match your search'}
          </p>
          <p className="text-sm text-slate-500">
            Add individual volumes or load the starter catalog to begin
            circulation.
          </p>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4">Book</th>
                  <th className="py-3 px-4">ISBN</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Shelf</th>
                  <th className="py-3 px-4 text-right">Available / Total</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredBooks.map((book) => {
                  const hasIssuedCopies =
                    book.availableCopies < book.totalCopies;
                  return (
                    <tr
                      key={book.id}
                      className="hover:bg-slate-50/70 transition-colors"
                    >
                      <td className="py-2.5 px-4">
                        <div className="flex items-center gap-3 min-w-[220px]">
                          <BookCover book={book} size="sm" />
                          <div className="min-w-0">
                            <p className="font-medium text-slate-900 truncate max-w-[260px]">
                              {book.title}
                            </p>
                            <p className="text-xs text-slate-500 truncate max-w-[260px]">
                              {book.author} · {book.publishedYear}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-2.5 px-4 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {book.isbn}
                      </td>
                      <td className="py-2.5 px-4 text-xs text-slate-600 whitespace-nowrap">
                        {book.category}
                      </td>
                      <td className="py-2.5 px-4 font-mono text-xs text-slate-600 whitespace-nowrap">
                        {book.shelfLocation}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono text-xs tabular-nums whitespace-nowrap">
                        <span
                          className={
                            book.availableCopies > 0
                              ? 'text-emerald-700 font-medium'
                              : 'text-red-700 font-medium'
                          }
                        >
                          {book.availableCopies}
                        </span>
                        <span className="text-slate-400">
                          {' '}
                          / {book.totalCopies}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onEditClick(book)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            disabled={hasIssuedCopies}
                            title={
                              hasIssuedCopies
                                ? 'All issued copies must be returned before deleting'
                                : `Delete ${book.title}`
                            }
                            onClick={() => {
                              setDeleteError(null);
                              setConfirmDeleteBook(book);
                            }}
                            className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors ${
                              hasIssuedCopies
                                ? 'text-slate-300 cursor-not-allowed'
                                : 'text-red-700 hover:bg-red-50 cursor-pointer'
                            }`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Delete</span>
                          </button>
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

      {confirmDeleteBook && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-book-title"
        >
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-md p-6 space-y-4">
            <h3
              id="delete-book-title"
              className="text-base font-semibold text-slate-900"
            >
              Remove book from catalog?
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              This will permanently remove{' '}
              <span className="font-medium text-slate-900">
                {confirmDeleteBook.title}
              </span>{' '}
              ({confirmDeleteBook.isbn}) from library inventory.
            </p>
            {deleteError && (
              <p
                role="alert"
                className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5"
              >
                {deleteError}
              </p>
            )}
            <div className="pt-2 flex items-center justify-end gap-3">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setConfirmDeleteBook(null)}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleConfirmDelete}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-red-600 hover:bg-red-700 rounded-lg disabled:opacity-60 cursor-pointer"
              >
                {deleting && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Delete Book</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

import { useMemo, useState } from 'react';
import {
  BookOpen,
  LayoutGrid,
  List,
  Loader2,
  Pencil,
  Plus,
  Search,
} from 'lucide-react';
import { BOOK_CATEGORIES, Book, Loan } from '../types/library';
import { BookCover } from './BookCover';

interface CatalogViewProps {
  books: Book[];
  userLoans: Loan[];
  loading: boolean;
  isAdminMode: boolean;
  onIssueClick: (book: Book) => void;
  onEditClick: (book: Book) => void;
  onAddBookClick: () => void;
  onSeedCatalog: () => Promise<void>;
}

type AvailabilityFilter = 'all' | 'available' | 'checked-out';
type LayoutMode = 'grid' | 'table';

export function CatalogView({
  books,
  userLoans,
  loading,
  isAdminMode,
  onIssueClick,
  onEditClick,
  onAddBookClick,
  onSeedCatalog,
}: CatalogViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [availabilityFilter, setAvailabilityFilter] =
    useState<AvailabilityFilter>('all');
  const [layoutMode, setLayoutMode] = useState<LayoutMode>('grid');
  const [seeding, setSeeding] = useState(false);

  const activeUserBookIds = useMemo(() => {
    return new Set(
      userLoans.filter((l) => l.status === 'issued').map((l) => l.bookId)
    );
  }, [userLoans]);

  const stats = useMemo(() => {
    const totalTitles = books.length;
    const totalCopies = books.reduce((sum, b) => sum + b.totalCopies, 0);
    const availableCopies = books.reduce((sum, b) => sum + b.availableCopies, 0);
    const checkedOutCopies = totalCopies - availableCopies;
    return { totalTitles, totalCopies, availableCopies, checkedOutCopies };
  }, [books]);

  const filteredBooks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return books.filter((book) => {
      if (categoryFilter !== 'all' && book.category !== categoryFilter) {
        return false;
      }
      if (availabilityFilter === 'available' && book.availableCopies <= 0) {
        return false;
      }
      if (availabilityFilter === 'checked-out' && book.availableCopies > 0) {
        return false;
      }
      if (!q) return true;
      return (
        book.title.toLowerCase().includes(q) ||
        book.author.toLowerCase().includes(q) ||
        book.isbn.toLowerCase().includes(q) ||
        book.shelfLocation.toLowerCase().includes(q)
      );
    });
  }, [books, searchQuery, categoryFilter, availabilityFilter]);

  const handleSeed = async () => {
    setSeeding(true);
    try {
      await onSeedCatalog();
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-slate-200 rounded-xl divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
        <div className="p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500">Catalog Titles</p>
          <p className="mt-1 text-2xl font-semibold text-slate-900 font-mono tabular-nums">
            {stats.totalTitles}
          </p>
        </div>
        <div className="p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500">Total Volumes</p>
          <p className="mt-1 text-2xl font-semibold text-slate-900 font-mono tabular-nums">
            {stats.totalCopies}
          </p>
        </div>
        <div className="p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500">Available on Shelf</p>
          <p className="mt-1 text-2xl font-semibold text-emerald-700 font-mono tabular-nums">
            {stats.availableCopies}
          </p>
        </div>
        <div className="p-4 sm:p-5">
          <p className="text-xs font-medium text-slate-500">Currently Issued</p>
          <p className="mt-1 text-2xl font-semibold text-amber-700 font-mono tabular-nums">
            {stats.checkedOutCopies}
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
            placeholder="Search by title, author, ISBN, or call number..."
            aria-label="Search library catalog"
            className="w-full pl-10 pr-4 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div
            className="inline-flex items-center p-1 bg-slate-100 rounded-lg"
            role="group"
            aria-label="Availability filter"
          >
            {(
              [
                { id: 'all', label: 'All Books' },
                { id: 'available', label: 'Available' },
                { id: 'checked-out', label: 'Checked Out' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setAvailabilityFilter(opt.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  availabilityFilter === opt.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <select
            aria-label="Filter by subject category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3 py-2 text-xs font-medium bg-white border border-slate-300 rounded-lg text-slate-700 focus:outline-none focus:border-[#1D4ED8]"
          >
            <option value="all">All Categories</option>
            {BOOK_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <div
            className="inline-flex items-center p-1 bg-slate-100 rounded-lg"
            role="group"
            aria-label="Catalog layout"
          >
            <button
              type="button"
              onClick={() => setLayoutMode('grid')}
              aria-label="Shelf grid view"
              className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                layoutMode === 'grid'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setLayoutMode('table')}
              aria-label="Catalog table view"
              className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                layoutMode === 'table'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="bg-white border border-slate-200 rounded-xl p-5 flex gap-4 animate-pulse"
            >
              <div className="w-20 h-28 bg-slate-200 rounded-md shrink-0" />
              <div className="flex-1 space-y-2.5">
                <div className="h-4 bg-slate-200 rounded w-3/4" />
                <div className="h-3 bg-slate-200 rounded w-1/2" />
                <div className="h-3 bg-slate-100 rounded w-full" />
                <div className="h-8 bg-slate-100 rounded w-28 mt-4" />
              </div>
            </div>
          ))}
        </div>
      ) : books.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-4">
          <BookOpen className="w-8 h-8 text-slate-400 mx-auto" />
          <div className="space-y-1 max-w-md mx-auto">
            <h2 className="text-lg font-semibold text-slate-900">
              The library catalog is empty
            </h2>
            <p className="text-sm text-slate-600">
              {isAdminMode
                ? 'Populate the catalog with 10 curated starter books or add your first custom volume.'
                : 'No books have been cataloged yet. Ask a Librarian to add titles to the collection.'}
            </p>
          </div>
          {isAdminMode && (
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={handleSeed}
                disabled={seeding}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors disabled:opacity-60 whitespace-nowrap cursor-pointer"
              >
                {seeding && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>Load 10 Starter Books</span>
              </button>
              <button
                type="button"
                onClick={onAddBookClick}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add Custom Book</span>
              </button>
            </div>
          )}
        </div>
      ) : filteredBooks.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-2">
          <p className="text-base font-medium text-slate-900">
            No matching books found
          </p>
          <p className="text-sm text-slate-500">
            Try clearing your search query or switching category and
            availability filters.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setCategoryFilter('all');
              setAvailabilityFilter('all');
            }}
            className="mt-2 px-4 py-2 text-xs font-medium text-[#1D4ED8] hover:underline cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : layoutMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredBooks.map((book) => {
            const isAvailable = book.availableCopies > 0;
            const userHasCopy = activeUserBookIds.has(book.id);

            return (
              <article
                key={book.id}
                className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4 hover:border-slate-300 transition-colors"
              >
                <div className="flex items-start gap-4">
                  <BookCover book={book} size="md" />
                  <div className="min-w-0 flex-1 space-y-1">
                    <h3 className="text-base font-semibold text-slate-900 leading-snug line-clamp-2">
                      {book.title}
                    </h3>
                    <p className="text-sm text-slate-600 truncate">
                      {book.author}
                    </p>
                    <p className="text-xs text-slate-500 flex flex-wrap items-center gap-1.5 pt-0.5">
                      <span>{book.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {book.publishedYear}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono">{book.shelfLocation}</span>
                    </p>
                    {book.summary && (
                      <p className="text-xs text-slate-500 leading-relaxed line-clamp-2 pt-1">
                        {book.summary}
                      </p>
                    )}
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p
                      className={`text-xs font-medium tabular-nums ${
                        isAvailable ? 'text-emerald-700' : 'text-red-700'
                      }`}
                    >
                      {isAvailable
                        ? `${book.availableCopies} of ${book.totalCopies} available`
                        : `0 of ${book.totalCopies} available · Waitlist`}
                    </p>
                    <p className="text-[11px] font-mono text-slate-400 truncate tabular-nums">
                      ISBN {book.isbn}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {isAdminMode && (
                      <button
                        type="button"
                        onClick={() => onEditClick(book)}
                        aria-label={`Edit ${book.title}`}
                        className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                    )}

                    {userHasCopy ? (
                      <span className="text-xs font-medium text-amber-700 whitespace-nowrap">
                        Borrowed by you
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={!isAvailable}
                        onClick={() => onIssueClick(book)}
                        className={`px-3.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                          isAvailable
                            ? 'bg-[#1D4ED8] text-white hover:bg-[#1E40AF] cursor-pointer'
                            : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                        }`}
                      >
                        Issue Book
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-3 px-4">Title &amp; Author</th>
                  <th className="py-3 px-4">ISBN</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Shelf</th>
                  <th className="py-3 px-4 text-right">Copies</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredBooks.map((book) => {
                  const isAvailable = book.availableCopies > 0;
                  const userHasCopy = activeUserBookIds.has(book.id);

                  return (
                    <tr
                      key={book.id}
                      className="hover:bg-slate-50/70 transition-colors"
                    >
                      <td className="py-2.5 px-4">
                        <div className="flex items-center gap-3 min-w-[220px]">
                          <BookCover book={book} size="sm" />
                          <div className="min-w-0">
                            <p className="font-medium text-slate-900 truncate max-w-[280px]">
                              {book.title}
                            </p>
                            <p className="text-xs text-slate-500 truncate max-w-[280px]">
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
                      <td className="py-2.5 px-4 text-right whitespace-nowrap">
                        <span
                          className={`font-mono text-xs font-medium tabular-nums ${
                            isAvailable ? 'text-emerald-700' : 'text-red-700'
                          }`}
                        >
                          {book.availableCopies}/{book.totalCopies}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          {isAdminMode && (
                            <button
                              type="button"
                              onClick={() => onEditClick(book)}
                              className="px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors cursor-pointer"
                            >
                              Edit
                            </button>
                          )}
                          {userHasCopy ? (
                            <span className="text-xs font-medium text-amber-700">
                              Borrowed
                            </span>
                          ) : (
                            <button
                              type="button"
                              disabled={!isAvailable}
                              onClick={() => onIssueClick(book)}
                              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                                isAvailable
                                  ? 'bg-[#1D4ED8] text-white hover:bg-[#1E40AF] cursor-pointer'
                                  : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                              }`}
                            >
                              Issue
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
    </div>
  );
}

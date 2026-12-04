import { useEffect, useMemo, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import {
  BookCopy,
  BookOpen,
  ClipboardList,
  Library,
  Loader2,
  LogOut,
  Menu,
  Plus,
  Users,
  X,
} from 'lucide-react';
import { auth, googleAuthProvider } from './lib/firebase';
import {
  addBook,
  adjustLoanDueDate,
  deleteBook,
  issueBook,
  returnLoan,
  seedStarterCatalog,
  settleLoanFine,
  subscribeAllLoans,
  subscribeAllMembers,
  subscribeCatalog,
  subscribeUserLoans,
  syncUserProfile,
  toggleMemberAdminRole,
  updateBook,
} from './lib/libraryService';
import {
  ActiveView,
  Book,
  BookFormInput,
  Loan,
  MemberProfile,
} from './types/library';
import { AuthGate } from './components/AuthGate';
import { BookFormModal } from './components/BookFormModal';
import { CatalogView } from './components/CatalogView';
import { CirculationDeskView } from './components/CirculationDeskView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { IssueBookModal } from './components/IssueBookModal';
import { ManageBooksView } from './components/ManageBooksView';
import { MembersView } from './components/MembersView';
import { MyLoansView } from './components/MyLoansView';

const VIEW_LABELS: Record<ActiveView, { title: string; subtitle: string }> = {
  catalog: {
    title: 'Library Catalog',
    subtitle: 'Search books by title, author, or ISBN and issue available copies.',
  },
  'my-loans': {
    title: 'My Loans & Fines',
    subtitle: 'Track your active checkouts, return dates, and overdue balances.',
  },
  circulation: {
    title: 'Circulation Desk',
    subtitle: 'Monitor all library loans, process returns, adjust due dates, and settle fines.',
  },
  'manage-books': {
    title: 'Manage Books',
    subtitle: 'Add, edit, or remove catalog records and manage shelf inventory.',
  },
  members: {
    title: 'Members & Roles',
    subtitle: 'Review active library members and manage Librarian permissions.',
  },
};

interface ToastMessage {
  id: number;
  tone: 'success' | 'error';
  text: string;
}

function LibraryWorkspace() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [isBootstrappedAdmin, setIsBootstrappedAdmin] = useState(false);
  const [viewAsMember, setViewAsMember] = useState(false);

  const [activeView, setActiveView] = useState<ActiveView>('catalog');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [books, setBooks] = useState<Book[]>([]);
  const [userLoans, setUserLoans] = useState<Loan[]>([]);
  const [allLoans, setAllLoans] = useState<Loan[]>([]);
  const [members, setMembers] = useState<MemberProfile[]>([]);

  const [booksLoading, setBooksLoading] = useState(true);
  const [loansLoading, setLoansLoading] = useState(true);
  const [adminDataLoading, setAdminDataLoading] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);

  const [bookModalOpen, setBookModalOpen] = useState(false);
  const [editingBook, setEditingBook] = useState<Book | null>(null);
  const [issuingBook, setIssuingBook] = useState<Book | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  const showToast = (text: string, tone: 'success' | 'error' = 'success') => {
    const id = Date.now();
    setToast({ id, tone, text });
    window.setTimeout(() => {
      setToast((current) => (current?.id === id ? null : current));
    }, 4000);
  };

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setDataError(null);

      if (!nextUser) {
        setIsAdmin(false);
        setIsBootstrappedAdmin(false);
        setViewAsMember(false);
        setBooks([]);
        setUserLoans([]);
        setAllLoans([]);
        setMembers([]);
        setAuthReady(true);
        return;
      }

      try {
        const roleInfo = await syncUserProfile(nextUser);
        setIsAdmin(roleInfo.isAdmin);
        setIsBootstrappedAdmin(roleInfo.isBootstrappedAdmin);
      } catch (err) {
        console.error('Profile sync error:', err);
        setDataError(
          'Signed in, but could not synchronize your member profile. Please try refreshing.'
        );
      } finally {
        setAuthReady(true);
      }
    });

    return () => unsub();
  }, []);

  useEffect(() => {
    if (!authReady || !user) return;

    setBooksLoading(true);
    setLoansLoading(true);

    const unsubCatalog = subscribeCatalog(
      (items) => {
        setBooks(items);
        setBooksLoading(false);
      },
      (err) => {
        setBooksLoading(false);
        setDataError(err.message);
      }
    );

    const unsubMyLoans = subscribeUserLoans(
      user.uid,
      (items) => {
        setUserLoans(items);
        setLoansLoading(false);
      },
      (err) => {
        setLoansLoading(false);
        setDataError(err.message);
      }
    );

    let unsubAllLoans: (() => void) | undefined;
    let unsubMembers: (() => void) | undefined;

    if (isBootstrappedAdmin) {
      setAdminDataLoading(true);
      unsubAllLoans = subscribeAllLoans(
        (items) => {
          setAllLoans(items);
          setAdminDataLoading(false);
        },
        (err) => {
          setAdminDataLoading(false);
          setDataError(err.message);
        }
      );

      unsubMembers = subscribeAllMembers(
        (items) => {
          setMembers(items);
        },
        (err) => {
          setDataError(err.message);
        }
      );
    }

    return () => {
      unsubCatalog();
      unsubMyLoans();
      unsubAllLoans?.();
      unsubMembers?.();
    };
  }, [authReady, user, isBootstrappedAdmin]);

  const effectiveAdminMode = isAdmin && !viewAsMember;

  useEffect(() => {
    if (
      !effectiveAdminMode &&
      (activeView === 'circulation' ||
        activeView === 'manage-books' ||
        activeView === 'members')
    ) {
      setActiveView('catalog');
    }
  }, [effectiveAdminMode, activeView]);

  const booksById = useMemo(() => {
    const map = new Map<string, Book>();
    for (const book of books) {
      map.set(book.id, book);
    }
    return map;
  }, [books]);

  const activeMyLoansCount = useMemo(
    () => userLoans.filter((l) => l.status === 'issued').length,
    [userLoans]
  );

  const handleSignIn = async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleAuthProvider);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Unable to sign in with Google.';
      if (!msg.includes('popup-closed-by-user')) {
        setAuthError(msg);
      }
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      setActiveView('catalog');
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Failed to sign out.',
        'error'
      );
    }
  };

  const handleSaveBook = async (input: BookFormInput) => {
    if (!user) return;
    if (editingBook) {
      await updateBook(editingBook, input);
      showToast(`Updated "${input.title.trim()}".`);
    } else {
      await addBook(input, user.uid);
      showToast(`Added "${input.title.trim()}" to the catalog.`);
    }
  };

  const handleDeleteBook = async (book: Book) => {
    await deleteBook(book);
    showToast(`Removed "${book.title}" from the catalog.`);
  };

  const handleSeedCatalog = async () => {
    if (!user) return;
    try {
      const count = await seedStarterCatalog(user.uid);
      showToast(`Loaded ${count} starter books into the library catalog.`);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Unable to seed catalog.',
        'error'
      );
    }
  };

  const handleConfirmIssue = async (book: Book, durationDays: number) => {
    if (!user) return;
    await issueBook(book, user, durationDays);
    showToast(`Issued "${book.title}" for ${durationDays} days.`);
  };

  const handleReturnLoan = async (loan: Loan, isAdminDesk = false) => {
    try {
      await returnLoan(loan, booksById.get(loan.bookId), false);
      showToast(
        isAdminDesk
          ? `Processed return for "${loan.bookTitle}".`
          : `Returned "${loan.bookTitle}" to the shelf.`
      );
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Failed to return book.',
        'error'
      );
    }
  };

  const handleSettleFine = async (loan: Loan) => {
    try {
      await settleLoanFine(loan);
      showToast(`Marked fine settled for "${loan.bookTitle}".`);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Failed to settle fine.',
        'error'
      );
    }
  };

  const handleAdjustDueDate = async (loanId: string, newDueDate: Date) => {
    try {
      await adjustLoanDueDate(loanId, newDueDate);
      showToast('Updated loan due date.');
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Failed to update due date.',
        'error'
      );
    }
  };

  const handleToggleRole = async (
    member: MemberProfile,
    makeAdmin: boolean
  ) => {
    if (!user) return;
    try {
      await toggleMemberAdminRole(member, makeAdmin, user.uid);
      showToast(
        makeAdmin
          ? `Granted Librarian role to ${member.displayName}.`
          : `Changed ${member.displayName} to Member role.`
      );
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Failed to update role.',
        'error'
      );
    }
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center">
        <div className="flex items-center gap-3 text-slate-600 text-sm">
          <Loader2 className="w-4 h-4 animate-spin text-[#1D4ED8]" />
          <span>Opening Athenaeum...</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return <AuthGate onSignIn={handleSignIn} authError={authError} />;
  }

  const memberNavItems: Array<{
    id: ActiveView;
    label: string;
    icon: typeof BookOpen;
    count?: number;
  }> = [
    { id: 'catalog', label: 'Catalog', icon: BookOpen, count: books.length },
    {
      id: 'my-loans',
      label: 'My Loans',
      icon: BookCopy,
      count: activeMyLoansCount,
    },
  ];

  const adminNavItems: Array<{
    id: ActiveView;
    label: string;
    icon: typeof BookOpen;
    count?: number;
  }> = [
    {
      id: 'circulation',
      label: 'Circulation Desk',
      icon: ClipboardList,
      count: isBootstrappedAdmin
        ? allLoans.filter((l) => l.status === 'issued').length
        : undefined,
    },
    { id: 'manage-books', label: 'Manage Books', icon: Library },
    {
      id: 'members',
      label: 'Members',
      icon: Users,
      count: isBootstrappedAdmin ? members.length : undefined,
    },
  ];

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full">
      <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200">
        <span className="text-lg font-bold tracking-tight text-slate-900 font-display whitespace-nowrap">
          Athenaeum
        </span>
        <button
          type="button"
          onClick={() => setMobileNavOpen(false)}
          aria-label="Close navigation"
          className="lg:hidden p-1.5 text-slate-500 hover:text-slate-900 rounded-lg cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <nav className="flex-1 p-4 space-y-6 overflow-y-auto">
        <div className="space-y-1">
          <p className="px-3 text-xs font-medium text-slate-400 mb-2">
            Member Module
          </p>
          {memberNavItems.map((item) => {
            const Icon = item.icon;
            const active = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveView(item.id);
                  setMobileNavOpen(false);
                }}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-[#1D4ED8]/10 text-[#1D4ED8]'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <span className="inline-flex items-center gap-2.5 truncate">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {typeof item.count === 'number' && (
                  <span className="font-mono text-xs tabular-nums text-slate-400">
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {effectiveAdminMode && (
          <div className="space-y-1 pt-4 border-t border-slate-200/80">
            <p className="px-3 text-xs font-medium text-slate-400 mb-2">
              Admin Module
            </p>
            {adminNavItems.map((item) => {
              const Icon = item.icon;
              const active = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveView(item.id);
                    setMobileNavOpen(false);
                  }}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-[#1D4ED8]/10 text-[#1D4ED8]'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  <span className="inline-flex items-center gap-2.5 truncate">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </span>
                  {typeof item.count === 'number' && (
                    <span className="font-mono text-xs tabular-nums text-slate-400">
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </nav>

      <div className="p-4 border-t border-slate-200 space-y-3">
        {isAdmin && (
          <div className="p-1 bg-slate-100 rounded-lg grid grid-cols-2 gap-1">
            <button
              type="button"
              onClick={() => setViewAsMember(false)}
              className={`py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                !viewAsMember
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Admin View
            </button>
            <button
              type="button"
              onClick={() => setViewAsMember(true)}
              className={`py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                viewAsMember
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Member View
            </button>
          </div>
        )}

        <div className="flex items-center justify-between gap-2 pt-1">
          <div className="flex items-center gap-2.5 min-w-0">
            {user.photoURL ? (
              <img
                src={user.photoURL}
                alt={user.displayName || 'Account avatar'}
                referrerPolicy="no-referrer"
                className="w-8 h-8 rounded-full object-cover border border-slate-200 shrink-0"
              />
            ) : (
              <div className="w-8 h-8 rounded-full bg-slate-200 text-slate-700 text-xs font-semibold flex items-center justify-center shrink-0">
                {(user.displayName || user.email || 'M')
                  .slice(0, 1)
                  .toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <p className="text-xs font-medium text-slate-900 truncate">
                {user.displayName || 'Library Member'}
              </p>
              <p className="text-[11px] text-slate-500 truncate">
                {effectiveAdminMode ? 'Librarian' : 'Member'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            aria-label="Sign out"
            title="Sign out"
            className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors shrink-0 cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );

  const currentHeading = VIEW_LABELS[activeView];

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex">
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-white border-r border-slate-200 z-30">
        {renderSidebarContent()}
      </aside>

      {mobileNavOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/40"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative w-64 max-w-[80vw] bg-white border-r border-slate-200 h-full z-50">
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 h-16 bg-white/95 backdrop-blur border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-400 hidden sm:inline whitespace-nowrap">
                Athenaeum
              </span>
              <span
                className="text-slate-300 hidden sm:inline"
                aria-hidden="true"
              >
                /
              </span>
              <span className="font-semibold text-slate-900 truncate">
                {currentHeading.title}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {effectiveAdminMode ? (
              <button
                type="button"
                onClick={() => {
                  setEditingBook(null);
                  setBookModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add Book</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setActiveView('my-loans')}
                className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                My Loans ({activeMyLoansCount})
              </button>
            )}
          </div>
        </header>

        <main className="flex-1 w-full max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8 space-y-6">
          <div className="space-y-1">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              {currentHeading.title}
            </h1>
            <p className="text-sm text-slate-600">{currentHeading.subtitle}</p>
          </div>

          {dataError && (
            <div
              role="alert"
              className="flex items-center justify-between gap-4 bg-red-50 border border-red-200 text-red-800 text-sm rounded-xl px-4 py-3"
            >
              <span className="truncate">{dataError}</span>
              <button
                type="button"
                onClick={() => setDataError(null)}
                className="text-xs font-medium text-red-700 hover:underline shrink-0 cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          )}

          {activeView === 'catalog' && (
            <CatalogView
              books={books}
              userLoans={userLoans}
              loading={booksLoading}
              isAdminMode={effectiveAdminMode}
              onIssueClick={(book) => setIssuingBook(book)}
              onEditClick={(book) => {
                setEditingBook(book);
                setBookModalOpen(true);
              }}
              onAddBookClick={() => {
                setEditingBook(null);
                setBookModalOpen(true);
              }}
              onSeedCatalog={handleSeedCatalog}
            />
          )}

          {activeView === 'my-loans' && (
            <MyLoansView
              loans={userLoans}
              booksById={booksById}
              loading={loansLoading}
              onReturnLoan={(loan) => handleReturnLoan(loan, false)}
              onBrowseCatalog={() => setActiveView('catalog')}
            />
          )}

          {activeView === 'circulation' && effectiveAdminMode && (
            <CirculationDeskView
              loans={allLoans}
              loading={adminDataLoading}
              canListAllRecords={isBootstrappedAdmin}
              onAdminReturnLoan={(loan) => handleReturnLoan(loan, true)}
              onSettleFine={handleSettleFine}
              onAdjustDueDate={handleAdjustDueDate}
            />
          )}

          {activeView === 'manage-books' && effectiveAdminMode && (
            <ManageBooksView
              books={books}
              loading={booksLoading}
              onAddClick={() => {
                setEditingBook(null);
                setBookModalOpen(true);
              }}
              onEditClick={(book) => {
                setEditingBook(book);
                setBookModalOpen(true);
              }}
              onDeleteBook={handleDeleteBook}
              onSeedCatalog={handleSeedCatalog}
            />
          )}

          {activeView === 'members' && effectiveAdminMode && (
            <MembersView
              members={members}
              loans={allLoans}
              currentUserId={user.uid}
              canListAllRecords={isBootstrappedAdmin}
              loading={adminDataLoading}
              onToggleRole={handleToggleRole}
            />
          )}
        </main>
      </div>

      <BookFormModal
        isOpen={bookModalOpen}
        editingBook={editingBook}
        onClose={() => {
          setBookModalOpen(false);
          setEditingBook(null);
        }}
        onSubmit={handleSaveBook}
      />

      <IssueBookModal
        book={issuingBook}
        onClose={() => setIssuingBook(null)}
        onConfirmIssue={handleConfirmIssue}
      />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed bottom-5 right-5 z-50 px-4 py-3 rounded-lg text-sm font-medium border shadow-sm ${
            toast.tone === 'error'
              ? 'bg-red-50 border-red-200 text-red-800'
              : 'bg-slate-900 border-slate-800 text-white'
          }`}
        >
          {toast.text}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <LibraryWorkspace />
    </ErrorBoundary>
  );
}

import { useState } from 'react';
import { ArrowRight, BookMarked, Loader2 } from 'lucide-react';
import { LIBRARY_BANNER_IMAGE } from '../types/library';

interface AuthGateProps {
  onSignIn: () => Promise<void>;
  authError: string | null;
}

export function AuthGate({ onSignIn, authError }: AuthGateProps) {
  const [signingIn, setSigningIn] = useState(false);
  const [bannerError, setBannerError] = useState(false);

  const handleSignIn = async () => {
    setSigningIn(true);
    try {
      await onSignIn();
    } finally {
      setSigningIn(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col">
      <header className="w-full max-w-[1280px] mx-auto px-6 lg:px-10 h-16 flex items-center justify-between gap-8 border-b border-slate-200/80">
        <div className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 font-display">
          Athenaeum
        </div>
        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
          <span className="whitespace-nowrap shrink-0">Catalog Search</span>
          <span className="whitespace-nowrap shrink-0">Circulation Desk</span>
          <span className="whitespace-nowrap shrink-0">Loan Tracking</span>
          <span className="whitespace-nowrap shrink-0">Fine Ledger</span>
        </nav>
        <button
          type="button"
          onClick={handleSignIn}
          disabled={signingIn}
          className="px-4 py-2 text-xs font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-60 cursor-pointer"
        >
          {signingIn ? 'Signing in...' : 'Sign In'}
        </button>
      </header>

      <main className="flex-1 w-full max-w-[1280px] mx-auto px-6 lg:px-10 py-10 lg:py-16 flex flex-col justify-center">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          <div className="lg:col-span-5 flex flex-col justify-center space-y-8">
            <div className="space-y-4">
              <p className="text-sm font-medium text-[#1D4ED8]">
                Library Management System
              </p>
              <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-bold tracking-tight text-slate-900 leading-[1.12]">
                Catalog, circulate, and track every volume in one ledger.
              </h1>
              <p className="text-base text-slate-600 leading-relaxed max-w-lg">
                Manage library book records with Admin controls, search the
                collection by title or author, issue and return books atomically,
                and track due dates and overdue fines in real time.
              </p>
            </div>

            <div className="space-y-3">
              <button
                type="button"
                onClick={handleSignIn}
                disabled={signingIn}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-3 px-6 py-3 text-sm font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E40AF] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8] rounded-lg transition-colors disabled:opacity-60 cursor-pointer"
              >
                {signingIn ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <ArrowRight className="w-4 h-4" />
                )}
                <span>Continue with Google</span>
              </button>

              {authError && (
                <p
                  role="alert"
                  className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-4 py-3"
                >
                  {authError}
                </p>
              )}

              <p className="text-xs text-slate-500">
                Sign in with Google to access your Member Loans and Librarian
                Admin Workspace.
              </p>
            </div>

            <div className="pt-6 border-t border-slate-200 grid grid-cols-2 gap-6">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  Admin Module
                </h2>
                <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                  Add, edit, and remove books, oversee all active loans, extend
                  due dates, and settle fines.
                </p>
              </div>
              <div>
                <h2 className="text-sm font-semibold text-slate-900">
                  Member Module
                </h2>
                <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                  Search by title, author, or ISBN, borrow available copies, and
                  return books with live fine tracking.
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="h-full min-h-[340px] lg:min-h-[480px] rounded-xl overflow-hidden border border-slate-200 bg-slate-100 relative">
              {!bannerError ? (
                <img
                  src={LIBRARY_BANNER_IMAGE}
                  alt="Athenaeum university library reading hall with oak study tables and bookshelves"
                  referrerPolicy="no-referrer"
                  onError={() => setBannerError(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center bg-slate-900 text-white p-8 gap-3">
                  <BookMarked className="w-10 h-10 text-slate-300" />
                  <p className="text-sm font-medium text-slate-200">
                    Athenaeum Central Reading Room
                  </p>
                </div>
              )}
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/80 via-slate-950/35 to-transparent p-6">
                <p className="text-sm font-medium text-white">
                  Real-time Inventory · Atomic Issue &amp; Return · Automated
                  $1.50/day Overdue Fine Ledger
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

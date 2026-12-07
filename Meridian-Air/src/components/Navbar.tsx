import { LogOut, User as UserIcon } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export type AppView = 'flights' | 'bookings' | 'cabins' | 'admin';

interface NavbarProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  bookingCount: number;
}

export function Navbar({ activeView, onNavigate, bookingCount }: NavbarProps) {
  const { user, isAdmin, authBusy, signInWithGoogle, signOutUser } = useAuth();

  const navItems: { id: AppView; label: string }[] = [
    { id: 'flights', label: 'Flights' },
    { id: 'bookings', label: bookingCount > 0 ? `My Bookings (${bookingCount})` : 'My Bookings' },
    { id: 'cabins', label: 'Cabins' },
    { id: 'admin', label: isAdmin ? 'Flight Operations' : 'Admin' },
  ];

  const firstName = user?.displayName?.split(' ')[0] || user?.email?.split('@')[0] || 'Account';

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-element brand wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('flights')}
          className="text-lg font-bold tracking-tight text-slate-950 hover:text-blue-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-700"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          Meridian Air
        </button>

        {/* Zone 2: Clean single-line text navigation links */}
        <nav className="hidden md:flex items-center gap-7" aria-label="Primary">
          {navItems.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`relative py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-700 ${
                  isActive
                    ? 'text-slate-950 after:absolute after:left-0 after:right-0 after:-bottom-[19px] after:h-[2px] after:bg-blue-700'
                    : 'text-slate-600 hover:text-slate-950'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="shrink-0">
          {user ? (
            <button
              type="button"
              disabled={authBusy}
              onClick={() => void signOutUser()}
              title={`Signed in as ${user.email || firstName}. Click to sign out.`}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              <UserIcon className="w-3.5 h-3.5 text-slate-600 shrink-0" />
              <span className="max-w-[110px] truncate">{firstName}</span>
              <span aria-hidden="true" className="text-slate-400">·</span>
              <LogOut className="w-3.5 h-3.5 text-slate-600 shrink-0" />
              <span>Sign Out</span>
            </button>
          ) : (
            <button
              type="button"
              disabled={authBusy}
              onClick={() => void signInWithGoogle()}
              className="px-4 py-2 text-xs font-semibold text-white bg-slate-950 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              {authBusy ? 'Signing In...' : 'Sign In'}
            </button>
          )}
        </div>
      </div>

      {/* Compact mobile nav bar */}
      <div className="md:hidden border-t border-slate-100 px-4 py-2 flex items-center gap-4 overflow-x-auto">
        {navItems.map((item) => {
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`text-xs font-medium py-1 whitespace-nowrap shrink-0 ${
                isActive ? 'text-blue-700 underline underline-offset-4' : 'text-slate-600'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>
    </header>
  );
}

import { User } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

export type ActiveView = 'explore' | 'cities' | 'saved' | 'admin';

interface HeaderProps {
  activeView: ActiveView;
  onNavigate: (view: ActiveView) => void;
  onOpenProfile: () => void;
}

export function Header({ activeView, onNavigate, onOpenProfile }: HeaderProps) {
  const { user, profile, authReady, signInWithGoogle } = useAuth();

  const navItems: { id: ActiveView; label: string }[] = [
    { id: 'explore', label: 'Explore' },
    { id: 'cities', label: 'Cities' },
    { id: 'saved', label: 'Saved' },
    { id: 'admin', label: 'Admin' },
  ];

  const accountLabel =
    profile?.displayName?.split(' ')[0] ||
    user?.displayName?.split(' ')[0] ||
    'Account';

  return (
    <header className="sticky top-0 z-40 bg-[#F8F7F4]/95 backdrop-blur-sm border-b border-[#E4E2DC]">
      <div className="max-w-[1240px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-element Brand Wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('explore')}
          className="font-serif text-xl font-semibold tracking-tight text-[#141413] hover:text-[#1D3557] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1D3557]"
        >
          Meridian
        </button>

        {/* Zone 2: Clean single-line text navigation links */}
        <nav
          aria-label="Primary navigation"
          className="flex items-center gap-6 sm:gap-8 overflow-x-auto"
        >
          {navItems.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1D3557] ${
                  isActive
                    ? 'text-[#141413] border-[#1D3557]'
                    : 'text-[#5C5A54] border-transparent hover:text-[#141413] hover:border-[#CFCBC2]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="shrink-0">
          {!authReady ? (
            <div className="h-9 w-24 rounded-lg bg-[#EAE7DF] animate-pulse" aria-hidden="true" />
          ) : user ? (
            <button
              type="button"
              onClick={onOpenProfile}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-[#141413] bg-white border border-[#D8D4CA] rounded-lg hover:border-[#1D3557] hover:text-[#1D3557] transition-colors whitespace-nowrap shrink-0 cursor-pointer max-w-[160px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D3557]"
            >
              <User className="w-4 h-4 shrink-0 text-[#1D3557]" aria-hidden="true" />
              <span className="truncate">{accountLabel}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => void signInWithGoogle()}
              className="px-4 py-2 text-sm font-medium text-white bg-[#1D3557] rounded-lg hover:bg-[#142640] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D3557]"
            >
              Sign In
            </button>
          )}
        </div>
      </div>
    </header>
  );
}

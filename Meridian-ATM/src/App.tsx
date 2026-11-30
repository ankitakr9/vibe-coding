import { useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  checkIsAdmin,
  subscribeAllAccounts,
  subscribeAllTransactions,
  subscribeUserAccounts,
  subscribeUserTransactions,
} from './lib/atmService';
import { auth, googleProvider } from './lib/firebase';
import type { AppView, AtmTransaction, BankAccount } from './types/atm';
import { AdminConsole } from './components/AdminConsole';
import { AtmTerminal } from './components/AtmTerminal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { OpenAccountModal } from './components/OpenAccountModal';
import { SecurityPinPanel } from './components/SecurityPinPanel';
import { TransactionHistory } from './components/TransactionHistory';
import { WelcomeScreen } from './components/WelcomeScreen';

function AtmApplication() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);

  const [view, setView] = useState<AppView>('terminal');
  const [userAccounts, setUserAccounts] = useState<BankAccount[]>([]);
  const [userTransactions, setUserTransactions] = useState<AtmTransaction[]>([]);
  const [allAccounts, setAllAccounts] = useState<BankAccount[]>([]);
  const [allTransactions, setAllTransactions] = useState<AtmTransaction[]>([]);

  const [dataLoading, setDataLoading] = useState(true);
  const [adminLoading, setAdminLoading] = useState(true);
  const [runtimeError, setRuntimeError] = useState<string | null>(null);
  const [showOpenAccountModal, setShowOpenAccountModal] = useState(false);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setRuntimeError(null);
      if (nextUser) {
        const adminStatus = await checkIsAdmin(nextUser.uid, nextUser.email);
        setIsAdmin(adminStatus);
      } else {
        setIsAdmin(false);
        setUserAccounts([]);
        setUserTransactions([]);
        setAllAccounts([]);
        setAllTransactions([]);
        setView('terminal');
      }
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  // Subscribe to current user's accounts & transactions when authenticated
  useEffect(() => {
    if (!authReady || !user) return;
    setDataLoading(true);
    let accLoaded = false;
    let txLoaded = false;

    const markDone = () => {
      if (accLoaded && txLoaded) {
        setDataLoading(false);
      }
    };

    const unsubAccounts = subscribeUserAccounts(
      user.uid,
      (rows) => {
        setUserAccounts(rows);
        accLoaded = true;
        markDone();
      },
      (err) => {
        setRuntimeError(err.message);
        setDataLoading(false);
      }
    );

    const unsubTx = subscribeUserTransactions(
      user.uid,
      (rows) => {
        setUserTransactions(rows);
        txLoaded = true;
        markDone();
      },
      (err) => {
        setRuntimeError(err.message);
        setDataLoading(false);
      }
    );

    return () => {
      unsubAccounts();
      unsubTx();
    };
  }, [authReady, user]);

  // Subscribe to system-wide accounts & transactions only for verified admins
  useEffect(() => {
    if (!authReady || !user || !isAdmin) return;
    setAdminLoading(true);
    let accLoaded = false;
    let txLoaded = false;

    const markDone = () => {
      if (accLoaded && txLoaded) {
        setAdminLoading(false);
      }
    };

    const unsubAllAcc = subscribeAllAccounts(
      (rows) => {
        setAllAccounts(rows);
        accLoaded = true;
        markDone();
      },
      (err) => {
        setRuntimeError(err.message);
        setAdminLoading(false);
      }
    );

    const unsubAllTx = subscribeAllTransactions(
      (rows) => {
        setAllTransactions(rows);
        txLoaded = true;
        markDone();
      },
      (err) => {
        setRuntimeError(err.message);
        setAdminLoading(false);
      }
    );

    return () => {
      unsubAllAcc();
      unsubAllTx();
    };
  }, [authReady, user, isAdmin]);

  const handleSignIn = async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in could not be completed.';
      if (!msg.includes('popup-closed-by-user')) {
        setAuthError(msg);
      }
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F6F7F9] flex items-center justify-center">
        <div className="text-sm font-medium text-slate-600">Initializing Meridian ATM...</div>
      </div>
    );
  }

  if (!user) {
    return <WelcomeScreen onSignIn={handleSignIn} error={authError} />;
  }

  const navItems: { id: AppView; label: string }[] = [
    { id: 'terminal', label: 'ATM Terminal' },
    { id: 'transactions', label: 'Transactions' },
    { id: 'cards', label: 'Cards & PIN' },
    ...(isAdmin ? [{ id: 'admin' as const, label: 'Admin Console' }] : []),
  ];

  return (
    <div className="min-h-screen bg-[#F6F7F9] flex flex-col">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="w-full bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-[1440px] mx-auto px-6 lg:px-10 h-16 flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => setView('terminal')}
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Meridian ATM
          </button>

          <nav
            aria-label="Primary navigation"
            className="flex items-center gap-6 overflow-x-auto"
          >
            {navItems.map((item) => {
              const active = view === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setView(item.id)}
                  className={`py-5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'border-teal-700 text-slate-900'
                      : 'border-transparent text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="px-4 py-2 text-xs font-semibold text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Sign Out
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto px-6 lg:px-10 py-8">
        {runtimeError && (
          <div
            role="alert"
            className="mb-6 p-4 rounded-xl border border-red-200 bg-red-50 text-sm text-red-800"
          >
            {runtimeError}
          </div>
        )}

        {view === 'terminal' && (
          <AtmTerminal
            userUid={user.uid}
            accounts={userAccounts}
            loading={dataLoading}
            onOpenNewAccount={() => setShowOpenAccountModal(true)}
            onNavigateToTransactions={() => setView('transactions')}
          />
        )}

        {view === 'transactions' && (
          <TransactionHistory
            transactions={userTransactions}
            accounts={userAccounts}
            loading={dataLoading}
            onGoToTerminal={() => setView('terminal')}
          />
        )}

        {view === 'cards' && (
          <SecurityPinPanel
            accounts={userAccounts}
            onOpenNewAccount={() => setShowOpenAccountModal(true)}
          />
        )}

        {view === 'admin' && isAdmin && (
          <AdminConsole
            adminUid={user.uid}
            adminEmail={user.email ?? ''}
            accounts={allAccounts}
            transactions={allTransactions}
            loading={adminLoading}
          />
        )}
      </main>

      <footer className="max-w-[1440px] w-full mx-auto px-6 lg:px-10 py-5 border-t border-slate-200 text-xs text-slate-500 flex flex-wrap items-center justify-between gap-4">
        <span>
          Signed in as {user.displayName ?? user.email} · {user.email}
          {isAdmin ? ' · Administrator' : ''}
        </span>
        <span>Meridian ATM Simulation System</span>
      </footer>

      {showOpenAccountModal && (
        <OpenAccountModal
          defaultOwnerUid={user.uid}
          defaultHolderName={user.displayName ?? ''}
          defaultHolderEmail={user.email ?? ''}
          onCreated={() => setShowOpenAccountModal(false)}
          onClose={() => setShowOpenAccountModal(false)}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AtmApplication />
    </ErrorBoundary>
  );
}

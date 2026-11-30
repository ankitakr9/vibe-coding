import { useState } from 'react';
import { ArrowRight, KeyRound, Landmark, ShieldCheck, ReceiptText } from 'lucide-react';

interface WelcomeScreenProps {
  onSignIn: () => Promise<void>;
  error: string | null;
}

const LOBBY_IMAGE_URL = '/src/assets/images/atm_bank_lobby_1796060946804.jpg';

export function WelcomeScreen({ onSignIn, error }: WelcomeScreenProps) {
  const [signingIn, setSigningIn] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  const handleClick = async () => {
    setSigningIn(true);
    try {
      await onSignIn();
    } finally {
      setSigningIn(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F6F7F9] flex flex-col">
      {/* Top Bar Contract: 3 zones, 1-line brand, concise nav, 1 primary action */}
      <header className="w-full bg-white border-b border-slate-200">
        <div className="max-w-[1440px] mx-auto px-6 lg:px-10 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            Meridian ATM
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            <a
              href="#capabilities"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Terminal
            </a>
            <a
              href="#capabilities"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Ledger
            </a>
            <a
              href="#capabilities"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              PIN Security
            </a>
            <a
              href="#capabilities"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Admin Console
            </a>
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={handleClick}
              disabled={signingIn}
              className="px-4 py-2 text-sm font-medium text-white bg-teal-700 rounded-lg hover:bg-teal-800 transition-colors disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {signingIn ? 'Signing in...' : 'Sign In'}
            </button>
          </div>
        </div>
      </header>

      {/* Main Split Hero: Balanced 1440px desktop presence with items-stretch */}
      <main id="top" className="flex-1 max-w-[1440px] w-full mx-auto px-6 lg:px-10 py-10 lg:py-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          {/* Left Content Panel */}
          <div className="lg:col-span-6 flex flex-col justify-between bg-white border border-slate-200 rounded-xl p-8 lg:p-12">
            <div>
              <p className="text-xs font-medium text-slate-500 tracking-wide mb-4">
                Banking Terminal Simulation · PIN Authentication · Persistent Ledger
              </p>

              <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-bold tracking-tight text-slate-900 leading-[1.12] [text-wrap:balance] mb-5">
                Precision ATM banking and account administration.
              </h1>

              <p className="text-base text-slate-600 leading-relaxed max-w-[54ch] mb-8">
                Authenticate with verified identity and 4-digit PIN security, execute atomic cash
                withdrawals, deposits, and balance inquiries, print itemized receipts, and manage
                customer accounts from a dedicated administrative console.
              </p>

              {error && (
                <div
                  role="alert"
                  className="mb-6 p-4 rounded-lg border border-red-200 bg-red-50 text-sm text-red-800"
                >
                  {error}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={handleClick}
                  disabled={signingIn}
                  className="inline-flex items-center gap-2.5 px-6 py-3 text-sm font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 transition-colors disabled:opacity-60 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>{signingIn ? 'Connecting to Meridian...' : 'Sign In with Google'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <span className="text-xs text-slate-500">
                  Instant account provisioning on first sign-in
                </span>
              </div>
            </div>

            <div className="pt-8 mt-10 border-t border-slate-100 grid grid-cols-3 gap-6">
              <div>
                <div className="font-mono tabular-nums text-lg font-semibold text-slate-900">
                  SHA-256
                </div>
                <div className="text-xs text-slate-500 mt-1">Salted PIN hashing</div>
              </div>
              <div>
                <div className="font-mono tabular-nums text-lg font-semibold text-slate-900">
                  3 Attempts
                </div>
                <div className="text-xs text-slate-500 mt-1">Auto-lockout guard</div>
              </div>
              <div>
                <div className="font-mono tabular-nums text-lg font-semibold text-slate-900">
                  Atomic
                </div>
                <div className="text-xs text-slate-500 mt-1">Balance &amp; ledger sync</div>
              </div>
            </div>
          </div>

          {/* Right Architectural Visual */}
          <div className="lg:col-span-6 relative rounded-xl overflow-hidden border border-slate-200 bg-slate-900 min-h-[360px]">
            {!imgFailed ? (
              <img
                src={LOBBY_IMAGE_URL}
                alt="Meridian architectural bank lobby with matte dark steel ATM kiosk"
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-full h-full object-cover lg:h-full"
              />
            ) : (
              <div className="w-full h-full min-h-[360px] bg-gradient-to-br from-slate-800 via-slate-900 to-teal-950 flex flex-col items-center justify-center p-10 text-center">
                <Landmark className="w-12 h-12 text-teal-400 mb-4" />
                <p className="text-lg font-semibold text-white">Meridian Private ATM Lobby</p>
                <p className="text-sm text-slate-400 mt-2 max-w-sm">
                  Secure terminal access for deposits, withdrawals, balance inquiries, and ledger
                  auditing.
                </p>
              </div>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/25 to-transparent flex flex-col justify-end p-8">
              <p className="text-xs font-mono text-teal-300 tracking-wide">
                Terminal MRD-ATM-01 · 24/7 Self-Service Kiosk
              </p>
              <p className="text-lg font-semibold text-white mt-1.5 max-w-md leading-snug">
                Real-time cash denomination dispensing, itemized receipts, and role-gated account
                oversight.
              </p>
            </div>
          </div>
        </div>

        {/* Full-Width 4-Column Capability Row */}
        <section
          id="capabilities"
          className="mt-10 bg-white border border-slate-200 rounded-xl divide-y md:divide-y-0 md:divide-x divide-slate-200 grid grid-cols-1 md:grid-cols-4"
        >
          <div className="p-6">
            <KeyRound className="w-5 h-5 text-teal-700 mb-3" />
            <h2 className="text-sm font-semibold text-slate-900 mb-1.5">PIN Authentication</h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              4-digit keypad entry verified against salted SHA-256 hashes with automatic 3-strike
              security lockout.
            </p>
          </div>
          <div className="p-6">
            <Landmark className="w-5 h-5 text-teal-700 mb-3" />
            <h2 className="text-sm font-semibold text-slate-900 mb-1.5">
              Deposits &amp; Withdrawals
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Fast cash presets, custom bill-multiple dispensing, daily withdrawal limits, and
              instant balance updates.
            </p>
          </div>
          <div className="p-6">
            <ReceiptText className="w-5 h-5 text-teal-700 mb-3" />
            <h2 className="text-sm font-semibold text-slate-900 mb-1.5">Immutable History</h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Every inquiry, deposit, withdrawal, and adjustment is recorded with reference codes
              and CSV statement export.
            </p>
          </div>
          <div className="p-6">
            <ShieldCheck className="w-5 h-5 text-teal-700 mb-3" />
            <h2 className="text-sm font-semibold text-slate-900 mb-1.5">Admin Account Control</h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              Administrators provision accounts, freeze or unlock cards, reset PINs, adjust daily
              limits, and audit the ledger.
            </p>
          </div>
        </section>
      </main>

      <footer className="max-w-[1440px] w-full mx-auto px-6 lg:px-10 py-6 border-t border-slate-200 text-xs text-slate-500 flex flex-wrap items-center justify-between gap-4">
        <span>Meridian ATM Simulation System</span>
        <span>Verified identity · Atomic ledger persistence · Printable receipts</span>
      </footer>
    </div>
  );
}

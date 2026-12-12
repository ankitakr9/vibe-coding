import { useState } from 'react';
import { ArrowRight, CheckCircle2, ClipboardCheck, PackageCheck, ShieldCheck } from 'lucide-react';
import { signInWithGoogle } from '../lib/firebase.ts';

const SHOWCASE_ITEMS = [
  {
    src: '/src/assets/images/product_hydraulic_valve_1796890059204.jpg',
    label: 'HV-CM24-SS',
    title: 'Hydraulic Manifold',
  },
  {
    src: '/src/assets/images/product_servo_motor_1796890058339.jpg',
    label: 'MD-BDS408-24V',
    title: 'Brushless Servo',
  },
  {
    src: '/src/assets/images/product_plc_controller_1796890058707.jpg',
    label: 'AU-PLC24-RCE',
    title: 'DIN-Rail PLC',
  },
  {
    src: '/src/assets/images/product_thermal_sensor_1796890059996.jpg',
    label: 'SN-IRPT-1000',
    title: 'Thermal Sensor',
  },
];

export function AuthGate() {
  const [signingIn, setSigningIn] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSignIn = async () => {
    setSigningIn(true);
    setError(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to complete sign-in.';
      setError(msg.replace('Firebase: ', ''));
    } finally {
      setSigningIn(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Top Bar Contract: 3 clean zones */}
      <header className="w-full bg-white border-b border-slate-200 px-6 lg:px-10 h-16 flex items-center justify-between gap-8">
        <span className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
          Meridian Supply
        </span>
        <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-slate-600">
          <a href="#modules" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
            Modules
          </a>
          <a href="#inventory" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
            Inventory
          </a>
          <a href="#fulfillment" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
            Fulfillment
          </a>
          <a href="#quality" className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0">
            Quality Loop
          </a>
        </nav>
        <div className="shrink-0">
          <button
            type="button"
            onClick={handleSignIn}
            disabled={signingIn}
            className="px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            {signingIn ? 'Signing in...' : 'Sign In'}
          </button>
        </div>
      </header>

      {/* Main Split Workspace Entry */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-6 lg:px-10 py-12 lg:py-16 grid grid-cols-1 lg:grid-cols-12 gap-12 items-stretch">
        <div className="lg:col-span-7 flex flex-col justify-between gap-10">
          <div>
            <p className="text-sm font-medium text-blue-700 mb-3">
              Supply Chain &amp; Inventory Operations
            </p>
            <h1 className="font-display text-4xl lg:text-5xl font-bold tracking-tight text-slate-900 leading-[1.12] [text-wrap:balance] max-w-2xl">
              Control inventory, procurement, and delivery quality in one ledger.
            </h1>
            <p className="mt-5 text-base text-slate-600 leading-relaxed max-w-xl">
              Coordinate real-time stock availability across warehouses, process buyer orders through
              verified fulfillment stages, and capture received-goods inspection feedback.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={handleSignIn}
                disabled={signingIn}
                className="inline-flex items-center gap-2.5 px-6 py-3 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                <span>{signingIn ? 'Connecting account...' : 'Sign in with Google'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <span className="text-sm text-slate-500">
                Role-based access for Administrators and Buyers
              </span>
            </div>

            {error && (
              <div className="mt-5 p-4 bg-red-50 border border-red-200 rounded-lg text-sm text-red-800 max-w-xl">
                {error}
              </div>
            )}
          </div>

          {/* Core Modules Summary */}
          <div id="modules" className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-8 border-t border-slate-200">
            <div id="inventory">
              <div className="flex items-center gap-2 text-slate-900 font-semibold text-sm mb-1.5">
                <ShieldCheck className="w-4 h-4 text-blue-700 shrink-0" />
                <span>Admin Operations Module</span>
              </div>
              <p className="text-sm text-slate-600 leading-relaxed">
                Manage catalog SKUs, restock thresholds, order approvals, carrier tracking codes,
                and quality resolution notes.
              </p>
            </div>
            <div id="fulfillment">
              <div className="flex items-center gap-2 text-slate-900 font-semibold text-sm mb-1.5">
                <PackageCheck className="w-4 h-4 text-blue-700 shrink-0" />
                <span>Buyer Procurement Module</span>
              </div>
              <p className="text-sm text-slate-600 leading-relaxed">
                Verify live stock availability, submit purchase orders with atomic inventory
                reservation, and track shipment milestones.
              </p>
            </div>
            <div id="quality" className="sm:col-span-2">
              <div className="flex items-center gap-2 text-slate-900 font-semibold text-sm mb-1.5">
                <ClipboardCheck className="w-4 h-4 text-blue-700 shrink-0" />
                <span>Received-Goods Feedback Loop</span>
              </div>
              <p className="text-sm text-slate-600 leading-relaxed">
                Inspect delivered shipments, log physical condition reports and ratings, and close
                the loop directly with supply administrators.
              </p>
            </div>
          </div>
        </div>

        {/* Right Showcase Panel */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-4 border-b border-slate-200">
              <h2 className="font-display text-base font-semibold text-slate-900">
                Active Industrial Catalog
              </h2>
              <span className="font-mono text-xs text-slate-500 tabular-nums">
                4 Featured SKUs
              </span>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-4">
              {SHOWCASE_ITEMS.map((item) => (
                <div key={item.label} className="flex flex-col">
                  <div className="aspect-[4/3] rounded-lg overflow-hidden bg-slate-100 border border-slate-200/80">
                    <img
                      src={item.src}
                      alt={item.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="mt-2">
                    <div className="text-sm font-medium text-slate-900 truncate">{item.title}</div>
                    <div className="font-mono text-xs text-slate-500">{item.label}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500">
            <span className="inline-flex items-center gap-1.5 text-emerald-700 font-medium">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Atomic Stock Sync Enabled
            </span>
            <span className="font-mono">Firestore + Auth</span>
          </div>
        </div>
      </main>
    </div>
  );
}

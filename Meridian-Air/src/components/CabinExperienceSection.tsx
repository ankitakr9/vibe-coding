import { useState } from 'react';
import { ArrowRight, Plane } from 'lucide-react';

interface CabinExperienceSectionProps {
  onBrowseFlights: () => void;
}

const CABIN_IMAGE = '/src/assets/images/cabin_business_suite_1796537617893.jpg';
const TERMINAL_IMAGE = '/src/assets/images/dest_terminal_lounge_1796537617554.jpg';

export function CabinExperienceSection({ onBrowseFlights }: CabinExperienceSectionProps) {
  const [cabinErr, setCabinErr] = useState(false);
  const [termErr, setTermErr] = useState(false);

  return (
    <section className="max-w-7xl mx-auto px-6 py-14 space-y-16">
      <div className="max-w-2xl">
        <p className="text-xs font-semibold text-blue-700 tracking-wide mb-2">
          Aircraft Specifications · Fleet Standards
        </p>
        <h2 className="text-3xl font-bold tracking-tight text-slate-950 mb-3">
          Two tailored cabins across every route
        </h2>
        <p className="text-base text-slate-600 leading-relaxed">
          Every aircraft in the Meridian Air schedule features a verified 56-seat cabin layout with
          real-time seat locking so your exact seat selection is confirmed on issue.
        </p>
      </div>

      {/* Editorial Feature 1: Business Suite */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-6 overflow-hidden rounded-xl border border-slate-200 bg-slate-100 min-h-[300px]">
          {!cabinErr ? (
            <img
              src={CABIN_IMAGE}
              alt="Meridian Air Business Cabin tailored slate wool suites with natural window light"
              referrerPolicy="no-referrer"
              onError={() => setCabinErr(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-8 bg-slate-100 text-slate-500">
              <Plane className="w-10 h-10 mb-2" />
              <span className="text-sm font-medium">Business Cabin — Rows 1–2</span>
            </div>
          )}
        </div>

        <div className="lg:col-span-6 flex flex-col justify-center bg-white border border-slate-200 rounded-xl p-8 lg:p-10">
          <div className="text-xs font-mono text-slate-500 mb-3">
            01. Business Suite · Rows 1–2 · 2–2 Configuration
          </div>
          <h3 className="text-2xl font-bold text-slate-950 mb-3">
            Direct aisle privacy and quiet work surfaces
          </h3>
          <p className="text-sm text-slate-600 leading-relaxed mb-6">
            Eight dedicated front-cabin suites arranged in a 2–2 layout (seats A, B, E, F) provide
            uninterrupted legroom, priority boarding at every departure gate, and flexible seat
            changes up to departure.
          </p>
          <dl className="grid grid-cols-3 gap-4 pt-6 border-t border-slate-100 mb-8">
            <div>
              <dt className="text-xs text-slate-500">Seat Pitch</dt>
              <dd className="font-mono text-base font-semibold text-slate-950 tabular-nums mt-0.5">
                78 in
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Cabin Seats</dt>
              <dd className="font-mono text-base font-semibold text-slate-950 tabular-nums mt-0.5">
                8 Suites
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Baggage</dt>
              <dd className="font-mono text-base font-semibold text-slate-950 tabular-nums mt-0.5">
                2 × 32 kg
              </dd>
            </div>
          </dl>
          <div>
            <button
              type="button"
              onClick={onBrowseFlights}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-slate-950 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <span>Inspect Business Availability</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Editorial Feature 2: Economy & Terminal Operations */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-6 order-2 lg:order-1 flex flex-col justify-center bg-white border border-slate-200 rounded-xl p-8 lg:p-10">
          <div className="text-xs font-mono text-slate-500 mb-3">
            02. Main Economy · Rows 3–10 · 3–3 Configuration
          </div>
          <h3 className="text-2xl font-bold text-slate-950 mb-3">
            Transparent fares and instant boarding passes
          </h3>
          <p className="text-sm text-slate-600 leading-relaxed mb-6">
            Forty-eight ergonomic main-cabin seats with real-time seat map visibility before
            checkout. Every reservation generates a verified six-character PNR immediately available
            in your passenger account.
          </p>
          <dl className="grid grid-cols-3 gap-4 pt-6 border-t border-slate-100 mb-8">
            <div>
              <dt className="text-xs text-slate-500">Seat Pitch</dt>
              <dd className="font-mono text-base font-semibold text-slate-950 tabular-nums mt-0.5">
                32 in
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Cabin Seats</dt>
              <dd className="font-mono text-base font-semibold text-slate-950 tabular-nums mt-0.5">
                48 Seats
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Check-In</dt>
              <dd className="font-mono text-base font-semibold text-slate-950 tabular-nums mt-0.5">
                Digital PNR
              </dd>
            </div>
          </dl>
          <div>
            <button
              type="button"
              onClick={onBrowseFlights}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <span>Search Open Flights</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="lg:col-span-6 order-1 lg:order-2 overflow-hidden rounded-xl border border-slate-200 bg-slate-100 min-h-[300px]">
          {!termErr ? (
            <img
              src={TERMINAL_IMAGE}
              alt="International departure hall with natural morning daylight and parked aircraft"
              referrerPolicy="no-referrer"
              onError={() => setTermErr(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-8 bg-slate-100 text-slate-500">
              <Plane className="w-10 h-10 mb-2" />
              <span className="text-sm font-medium">Departure Terminal & Economy Cabin</span>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

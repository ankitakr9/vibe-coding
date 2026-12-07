import { useMemo, useState } from 'react';
import { ArrowLeftRight, Calendar, Plane, Search, X } from 'lucide-react';
import { AIRPORTS, type CabinClass, type Flight } from '../types/airline';

export interface SearchFilters {
  origin: string;
  destination: string;
  date: string;
  cabin: 'all' | CabinClass;
}

interface FlightSearchHeroProps {
  flights: Flight[];
  filters: SearchFilters;
  onChange: (next: SearchFilters) => void;
  onReset: () => void;
  totalMatching: number;
}

const HERO_IMAGE = '/src/assets/images/hero_aviation_wing_1796537619172.jpg';

const POPULAR_ROUTES = [
  { origin: 'JFK', destination: 'LHR', label: 'New York to London' },
  { origin: 'JFK', destination: 'LAX', label: 'New York to Los Angeles' },
  { origin: 'SFO', destination: 'HND', label: 'San Francisco to Tokyo' },
  { origin: 'LHR', destination: 'ZRH', label: 'London to Zurich' },
];

export function FlightSearchHero({
  flights,
  filters,
  onChange,
  onReset,
  totalMatching,
}: FlightSearchHeroProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const { originOptions, destinationOptions } = useMemo(() => {
    const airportMap = new Map<string, string>();
    for (const a of AIRPORTS) {
      airportMap.set(a.code, a.city);
    }

    const originCounts = new Map<string, number>();
    const destCounts = new Map<string, number>();
    for (const f of flights) {
      airportMap.set(f.originCode, f.originCity);
      airportMap.set(f.destinationCode, f.destinationCity);
      originCounts.set(f.originCode, (originCounts.get(f.originCode) || 0) + 1);
      destCounts.set(f.destinationCode, (destCounts.get(f.destinationCode) || 0) + 1);
    }

    const allCodes = Array.from(airportMap.keys()).sort();
    const origins = allCodes
      .filter((code) => (originCounts.get(code) || 0) > 0 || filters.origin === code)
      .map((code) => ({
        code,
        city: airportMap.get(code) || code,
        count: originCounts.get(code) || 0,
      }));

    const destinations = allCodes
      .filter((code) => (destCounts.get(code) || 0) > 0 || filters.destination === code)
      .map((code) => ({
        code,
        city: airportMap.get(code) || code,
        count: destCounts.get(code) || 0,
      }));

    return {
      originOptions: origins.length > 0 ? origins : AIRPORTS.map((a) => ({ code: a.code, city: a.city, count: 0 })),
      destinationOptions: destinations.length > 0 ? destinations : AIRPORTS.map((a) => ({ code: a.code, city: a.city, count: 0 })),
    };
  }, [flights, filters.origin, filters.destination]);

  const handleSwap = () => {
    onChange({
      ...filters,
      origin: filters.destination,
      destination: filters.origin,
    });
  };

  const hasActiveFilter =
    Boolean(filters.origin) ||
    Boolean(filters.destination) ||
    Boolean(filters.date) ||
    filters.cabin !== 'all';

  return (
    <section className="relative bg-slate-950 overflow-hidden">
      {/* Background photographic canvas with measured contrast scrim */}
      <div className="absolute inset-0">
        {!imgFailed ? (
          <img
            src={HERO_IMAGE}
            alt="Meridian Air commercial aircraft wing above high-altitude cloud layer"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover object-center opacity-55"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-slate-900 via-blue-950 to-slate-950 flex items-center justify-end pr-20 opacity-90">
            <Plane className="w-40 h-40 text-slate-800/50" aria-hidden="true" />
          </div>
        )}
        <div
          className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-950/70 to-slate-950/35"
          aria-hidden="true"
        />
      </div>

      <div className="relative max-w-7xl mx-auto px-6 pt-14 pb-16 lg:pt-20 lg:pb-20">
        <div className="max-w-2xl mb-10">
          <p className="text-sm font-medium text-blue-200 tracking-wide mb-3">
            Global Schedule · Real-Time Cabin Inventory
          </p>
          <h1
            className="text-white font-bold tracking-tight leading-[1.08] mb-4"
            style={{ fontSize: 'clamp(2.25rem, 4vw, 3.5rem)' }}
          >
            Direct departures, verified seats.
          </h1>
          <p className="text-base text-slate-200 leading-relaxed max-w-xl">
            Search scheduled routes by origin, destination, and date. Inspect live cabin availability
            before confirming your boarding pass.
          </p>
        </div>

        {/* Unified Flight Search Bar */}
        <div className="bg-white rounded-xl p-5 lg:p-6 shadow-xl shadow-slate-950/20 border border-slate-200">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
            {/* Origin */}
            <div className="md:col-span-3">
              <label
                htmlFor="search-origin"
                className="block text-xs font-semibold text-slate-600 mb-1.5"
              >
                Origin
              </label>
              <select
                id="search-origin"
                value={filters.origin}
                onChange={(e) => onChange({ ...filters, origin: e.target.value })}
                className="w-full h-11 px-3 text-sm font-medium text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-700 focus:bg-white transition-colors"
              >
                <option value="">All Departure Airports</option>
                {originOptions.map((a) => (
                  <option key={a.code} value={a.code}>
                    {a.code} — {a.city}
                    {a.count > 0 ? ` (${a.count})` : ''}
                  </option>
                ))}
              </select>
            </div>

            {/* Swap Button */}
            <div className="hidden md:flex md:col-span-1 justify-center pb-1">
              <button
                type="button"
                onClick={handleSwap}
                aria-label="Swap origin and destination"
                title="Swap origin and destination"
                className="w-10 h-10 inline-flex items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:text-blue-700 hover:border-blue-300 hover:bg-blue-50/50 transition-colors cursor-pointer"
              >
                <ArrowLeftRight className="w-4 h-4" />
              </button>
            </div>

            {/* Destination */}
            <div className="md:col-span-3">
              <label
                htmlFor="search-destination"
                className="block text-xs font-semibold text-slate-600 mb-1.5"
              >
                Destination
              </label>
              <select
                id="search-destination"
                value={filters.destination}
                onChange={(e) => onChange({ ...filters, destination: e.target.value })}
                className="w-full h-11 px-3 text-sm font-medium text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-700 focus:bg-white transition-colors"
              >
                <option value="">All Arrival Airports</option>
                {destinationOptions.map((a) => (
                  <option key={a.code} value={a.code}>
                    {a.code} — {a.city}
                    {a.count > 0 ? ` (${a.count})` : ''}
                  </option>
                ))}
              </select>
            </div>

            {/* Departure Date */}
            <div className="md:col-span-3">
              <label
                htmlFor="search-date"
                className="block text-xs font-semibold text-slate-600 mb-1.5"
              >
                Departure Date
              </label>
              <div className="relative">
                <Calendar className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="search-date"
                  type="date"
                  value={filters.date}
                  onChange={(e) => onChange({ ...filters, date: e.target.value })}
                  className="w-full h-11 pl-9 pr-3 text-sm font-medium text-slate-900 bg-slate-50 border border-slate-200 rounded-lg tabular-nums focus:outline-none focus:border-blue-700 focus:bg-white transition-colors"
                />
              </div>
            </div>

            {/* Primary Search Anchor / Jump to results */}
            <div className="md:col-span-2">
              <a
                href="#flight-timetable"
                className="w-full h-11 px-4 inline-flex items-center justify-center gap-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap"
              >
                <Search className="w-4 h-4 shrink-0" />
                <span>View ({totalMatching})</span>
              </a>
            </div>
          </div>

          {/* Secondary Quick Route Row — Clean unboxed text buttons */}
          <div className="mt-4 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-600">
              <span className="font-semibold text-slate-500">Frequent corridors:</span>
              {POPULAR_ROUTES.map((route) => {
                const selected =
                  filters.origin === route.origin && filters.destination === route.destination;
                return (
                  <button
                    key={`${route.origin}-${route.destination}`}
                    type="button"
                    onClick={() =>
                      onChange({
                        ...filters,
                        origin: route.origin,
                        destination: route.destination,
                      })
                    }
                    className={`transition-colors whitespace-nowrap cursor-pointer ${
                      selected
                        ? 'text-blue-700 font-semibold underline underline-offset-4'
                        : 'text-slate-700 hover:text-blue-700'
                    }`}
                  >
                    <span className="font-mono">{route.origin}</span>
                    <span aria-hidden="true" className="mx-1 text-slate-400">
                      →
                    </span>
                    <span className="font-mono">{route.destination}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-4">
              {/* Cabin Filter Segmented Control */}
              <div className="inline-flex items-center p-0.5 bg-slate-100 rounded-lg">
                {(['all', 'economy', 'business'] as const).map((cabin) => (
                  <button
                    key={cabin}
                    type="button"
                    onClick={() => onChange({ ...filters, cabin })}
                    className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                      filters.cabin === cabin
                        ? 'bg-white text-slate-950 shadow-xs'
                        : 'text-slate-600 hover:text-slate-950'
                    }`}
                  >
                    {cabin === 'all' ? 'All Cabins' : cabin === 'economy' ? 'Economy' : 'Business'}
                  </button>
                ))}
              </div>

              {hasActiveFilter && (
                <button
                  type="button"
                  onClick={onReset}
                  className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-950 whitespace-nowrap cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  Clear
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

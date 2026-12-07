import { useMemo, useState } from 'react';
import { ArrowRight, Plane, SlidersHorizontal } from 'lucide-react';
import {
  formatCurrency,
  formatDuration,
  type CabinClass,
  type Flight,
  type FlightStatus,
} from '../types/airline';

interface FlightListProps {
  flights: Flight[];
  loading: boolean;
  error: string | null;
  cabinFilter: 'all' | CabinClass;
  isAdmin: boolean;
  isPreviewSchedule: boolean;
  relaxedMatchNotice: string | null;
  onSelectFlight: (flight: Flight) => void;
  onResetFilters: () => void;
  onSeedFlights?: () => Promise<void>;
  seeding?: boolean;
}

type SortKey = 'departure' | 'price' | 'seats';

const STATUS_META: Record<FlightStatus, { label: string; textClass: string }> = {
  scheduled: { label: 'On Time', textClass: 'text-emerald-700' },
  boarding: { label: 'Boarding', textClass: 'text-blue-700' },
  delayed: { label: 'Delayed', textClass: 'text-amber-700' },
  cancelled: { label: 'Cancelled', textClass: 'text-red-700' },
};

export function FlightList({
  flights,
  loading,
  error,
  cabinFilter,
  isAdmin,
  isPreviewSchedule,
  relaxedMatchNotice,
  onSelectFlight,
  onResetFilters,
  onSeedFlights,
  seeding,
}: FlightListProps) {
  const [sortBy, setSortBy] = useState<SortKey>('departure');
  const [statusFilter, setStatusFilter] = useState<'all' | FlightStatus>('all');

  const sortedFlights = useMemo(() => {
    const filtered =
      statusFilter === 'all' ? flights : flights.filter((f) => f.status === statusFilter);

    return [...filtered].sort((a, b) => {
      if (sortBy === 'price') {
        const pa = cabinFilter === 'business' ? a.businessPrice : a.economyPrice;
        const pb = cabinFilter === 'business' ? b.businessPrice : b.economyPrice;
        return pa - pb;
      }
      if (sortBy === 'seats') {
        return b.availableSeats - a.availableSeats;
      }
      return `${a.departureDate} ${a.departureTime}`.localeCompare(
        `${b.departureDate} ${b.departureTime}`
      );
    });
  }, [flights, sortBy, statusFilter, cabinFilter]);

  return (
    <section id="flight-timetable" className="max-w-7xl mx-auto px-6 py-12">
      {/* Preview Schedule Notice when live DB is not yet populated */}
      {!loading && isPreviewSchedule && (
        <div className="mb-6 bg-white border border-slate-200 rounded-xl px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="text-sm text-slate-700">
            <span className="font-semibold text-slate-950">Sample timetable active.</span>{' '}
            {isAdmin
              ? 'Publish these 10 flights to your Firestore database to activate live seat booking.'
              : 'Sign in with an administrator account to publish flights for live ticket booking.'}
          </div>
          {isAdmin && onSeedFlights && (
            <button
              type="button"
              disabled={seeding}
              onClick={() => void onSeedFlights()}
              className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              {seeding ? 'Publishing...' : 'Publish Schedule (10 Flights)'}
            </button>
          )}
        </div>
      )}

      {/* Relaxed Search Fallback Notice */}
      {!loading && relaxedMatchNotice && (
        <div className="mb-6 bg-blue-50/70 border border-blue-200 rounded-xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 text-sm text-slate-800">
          <span>{relaxedMatchNotice}</span>
          <button
            type="button"
            onClick={onResetFilters}
            className="text-xs font-semibold text-blue-700 hover:underline whitespace-nowrap cursor-pointer"
          >
            Show all flights
          </button>
        </div>
      )}

      {/* Section Header & Operational Controls */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-slate-200 mb-6">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-950">
            Scheduled Departures
          </h2>
          <p className="text-sm text-slate-600 mt-1 tabular-nums">
            {loading
              ? 'Loading current flight timetable...'
              : `${sortedFlights.length} ${sortedFlights.length === 1 ? 'flight' : 'flights'} available for seat selection`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          {/* Status filter tabs */}
          <div className="inline-flex items-center p-1 bg-slate-100 rounded-lg">
            {(['all', 'scheduled', 'boarding', 'delayed'] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  statusFilter === status
                    ? 'bg-white text-slate-950 shadow-xs'
                    : 'text-slate-600 hover:text-slate-950'
                }`}
              >
                {status === 'all'
                  ? 'All Statuses'
                  : status === 'scheduled'
                  ? 'On Time'
                  : status === 'boarding'
                  ? 'Boarding'
                  : 'Delayed'}
              </button>
            ))}
          </div>

          {/* Sort dropdown */}
          <div className="inline-flex items-center gap-2 text-xs text-slate-600">
            <SlidersHorizontal className="w-3.5 h-3.5 text-slate-400" />
            <label htmlFor="flight-sort" className="sr-only">
              Sort flights
            </label>
            <select
              id="flight-sort"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortKey)}
              className="h-9 px-3 text-xs font-medium text-slate-800 bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-700"
            >
              <option value="departure">Sort by Departure</option>
              <option value="price">Sort by Lowest Fare</option>
              <option value="seats">Sort by Seat Availability</option>
            </select>
          </div>
        </div>
      </div>

      {/* Error State */}
      {error && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-5 text-sm text-red-800 mb-6">
          {error}
        </div>
      )}

      {/* Loading Skeletons */}
      {loading && (
        <div className="space-y-4">
          {[1, 2, 3, 4].map((idx) => (
            <div
              key={idx}
              className="bg-white border border-slate-200 rounded-xl p-6 animate-pulse grid grid-cols-1 lg:grid-cols-12 gap-6 items-center"
            >
              <div className="lg:col-span-3 space-y-2">
                <div className="h-5 w-24 bg-slate-200 rounded" />
                <div className="h-4 w-40 bg-slate-100 rounded" />
              </div>
              <div className="lg:col-span-5 flex items-center justify-between gap-4">
                <div className="h-8 w-20 bg-slate-200 rounded" />
                <div className="flex-1 h-2 bg-slate-100 rounded" />
                <div className="h-8 w-20 bg-slate-200 rounded" />
              </div>
              <div className="lg:col-span-4 flex items-center justify-end gap-4">
                <div className="h-8 w-24 bg-slate-200 rounded" />
                <div className="h-10 w-28 bg-slate-200 rounded-lg" />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Empty State */}
      {!loading && !error && sortedFlights.length === 0 && (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
          <Plane className="w-8 h-8 text-slate-400 mx-auto mb-3" />
          <h3 className="text-lg font-semibold text-slate-900 mb-1">No matching flights found</h3>
          <p className="text-sm text-slate-600 max-w-md mx-auto mb-6">
            {flights.length === 0
              ? 'The flight schedule currently has no published departures. Administrators can load the initial route schedule or add flights in Flight Operations.'
              : 'Try clearing your origin, destination, or date filters to inspect all scheduled departures.'}
          </p>
          <div className="flex items-center justify-center gap-3 flex-wrap">
            {flights.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setStatusFilter('all');
                  onResetFilters();
                }}
                className="px-4 py-2 text-sm font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                Reset Search Filters
              </button>
            )}
            {flights.length === 0 && isAdmin && onSeedFlights && (
              <button
                type="button"
                disabled={seeding}
                onClick={() => void onSeedFlights()}
                className="px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50"
              >
                {seeding ? 'Publishing Schedule...' : 'Publish Sample Schedule (8 Flights)'}
              </button>
            )}
          </div>
        </div>
      )}

      {/* Populated Flight Rows */}
      {!loading && sortedFlights.length > 0 && (
        <div className="space-y-3">
          {sortedFlights.map((flight) => {
            const statusInfo = STATUS_META[flight.status] ?? STATUS_META.scheduled;
            const isCancelled = flight.status === 'cancelled';
            const isSoldOut = flight.availableSeats <= 0;
            const isLowSeats = flight.availableSeats > 0 && flight.availableSeats <= 8;
            const primaryPrice =
              cabinFilter === 'business' ? flight.businessPrice : flight.economyPrice;

            return (
              <article
                key={flight.id}
                className="bg-white border border-slate-200 hover:border-slate-300 rounded-xl px-6 py-5 transition-colors grid grid-cols-1 lg:grid-cols-12 gap-6 items-center"
              >
                {/* Flight Identity & Operational Metadata (Zero-Pill discipline) */}
                <div className="lg:col-span-3">
                  <div className="flex items-center gap-2.5">
                    <span className="font-mono text-base font-semibold text-slate-950 tracking-tight">
                      {flight.flightNumber}
                    </span>
                    <span aria-hidden="true" className="text-slate-300">
                      ·
                    </span>
                    <span className={`text-xs font-semibold ${statusInfo.textClass}`}>
                      {statusInfo.label}
                    </span>
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
                    <span>{flight.aircraft}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono">Gate {flight.gate}</span>
                  </div>
                  <div className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
                    {flight.departureDate}
                  </div>
                </div>

                {/* Route & Timetable Axis */}
                <div className="lg:col-span-5 flex items-center justify-between gap-4">
                  <div className="min-w-[82px]">
                    <div className="font-mono text-xl font-semibold text-slate-950 tabular-nums leading-none">
                      {flight.departureTime}
                    </div>
                    <div className="mt-1 text-sm font-semibold text-slate-800 font-mono">
                      {flight.originCode}
                    </div>
                    <div className="text-xs text-slate-500 truncate max-w-[110px]">
                      {flight.originCity}
                    </div>
                  </div>

                  <div className="flex-1 flex flex-col items-center px-2">
                    <span className="text-xs font-mono text-slate-500 tabular-nums mb-1.5">
                      {formatDuration(flight.durationMinutes)}
                    </span>
                    <div className="w-full flex items-center gap-2">
                      <div className="h-[1px] flex-1 bg-slate-300" />
                      <Plane className="w-3.5 h-3.5 text-slate-500 shrink-0" aria-hidden="true" />
                      <div className="h-[1px] flex-1 bg-slate-300" />
                    </div>
                    <span className="text-[11px] text-slate-500 mt-1">Nonstop</span>
                  </div>

                  <div className="min-w-[82px] text-right">
                    <div className="font-mono text-xl font-semibold text-slate-950 tabular-nums leading-none">
                      {flight.arrivalTime}
                    </div>
                    <div className="mt-1 text-sm font-semibold text-slate-800 font-mono">
                      {flight.destinationCode}
                    </div>
                    <div className="text-xs text-slate-500 truncate max-w-[110px] ml-auto">
                      {flight.destinationCity}
                    </div>
                  </div>
                </div>

                {/* Pricing, Seat Inventory & Action */}
                <div className="lg:col-span-4 flex flex-col sm:flex-row lg:justify-end items-start sm:items-center gap-5 pt-4 lg:pt-0 border-t lg:border-t-0 border-slate-100">
                  <div className="sm:text-right">
                    <div className="font-mono text-xl font-semibold text-slate-950 tabular-nums">
                      {formatCurrency(primaryPrice)}
                    </div>
                    <div className="text-xs text-slate-500 tabular-nums mt-0.5">
                      {cabinFilter === 'business'
                        ? `Economy ${formatCurrency(flight.economyPrice)}`
                        : `Business ${formatCurrency(flight.businessPrice)}`}
                    </div>
                    <div
                      className={`text-xs font-medium tabular-nums mt-1 ${
                        isSoldOut
                          ? 'text-red-700'
                          : isLowSeats
                          ? 'text-amber-700'
                          : 'text-slate-600'
                      }`}
                    >
                      {isSoldOut
                        ? 'Sold out'
                        : `${flight.availableSeats} of ${flight.totalSeats} seats open`}
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={isCancelled || isSoldOut}
                    onClick={() => onSelectFlight(flight)}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:bg-slate-200 disabled:text-slate-500 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <span>
                      {isCancelled ? 'Cancelled' : isSoldOut ? 'Full' : 'Select Seat'}
                    </span>
                    {!isCancelled && !isSoldOut && <ArrowRight className="w-4 h-4 shrink-0" />}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

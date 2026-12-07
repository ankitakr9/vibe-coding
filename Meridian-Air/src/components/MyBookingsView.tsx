import { useMemo, useState } from 'react';
import { Lock, Plane, Ticket } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { cancelBooking } from '../lib/firestoreService';
import { formatCurrency, type Booking } from '../types/airline';

interface MyBookingsViewProps {
  bookings: Booking[];
  loading: boolean;
  error: string | null;
  onRefresh: () => Promise<void>;
  onBrowseFlights: () => void;
}

export function MyBookingsView({
  bookings,
  loading,
  error,
  onRefresh,
  onBrowseFlights,
}: MyBookingsViewProps) {
  const { user, authBusy, signInWithGoogle } = useAuth();
  const [filter, setFilter] = useState<'all' | 'confirmed' | 'cancelled'>('all');
  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const visibleBookings = useMemo(() => {
    if (filter === 'all') return bookings;
    return bookings.filter((b) => b.status === filter);
  }, [bookings, filter]);

  const handleConfirmCancel = async (booking: Booking) => {
    setCancellingId(booking.id);
    setActionError(null);
    try {
      await cancelBooking(booking);
      setConfirmCancelId(null);
      await onRefresh();
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : 'Unable to cancel reservation right now.'
      );
    } finally {
      setCancellingId(null);
    }
  };

  if (!user) {
    return (
      <section className="max-w-3xl mx-auto px-6 py-20 text-center">
        <div className="bg-white border border-slate-200 rounded-xl p-10">
          <Lock className="w-8 h-8 text-slate-400 mx-auto mb-3" />
          <h1 className="text-2xl font-bold text-slate-950 mb-2">Sign in to view your bookings</h1>
          <p className="text-sm text-slate-600 max-w-md mx-auto mb-6">
            Access your electronic boarding passes, seat assignments, PNR booking references, and
            cancellation options.
          </p>
          <button
            type="button"
            disabled={authBusy}
            onClick={() => void signInWithGoogle()}
            className="px-5 py-2.5 text-sm font-semibold text-white bg-slate-950 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50"
          >
            {authBusy ? 'Signing In...' : 'Sign In with Google'}
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="max-w-5xl mx-auto px-6 py-12">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-slate-200 mb-8">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-950">My Bookings</h1>
          <p className="text-sm text-slate-600 mt-1">
            Electronic boarding passes and reservation history for {user.email}
          </p>
        </div>

        <div className="inline-flex items-center p-1 bg-slate-100 rounded-lg self-start">
          {(['all', 'confirmed', 'cancelled'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                filter === tab
                  ? 'bg-white text-slate-950 shadow-xs'
                  : 'text-slate-600 hover:text-slate-950'
              }`}
            >
              {tab === 'all' ? 'All Tickets' : tab === 'confirmed' ? 'Confirmed' : 'Cancelled'}
            </button>
          ))}
        </div>
      </div>

      {(error || actionError) && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-800">
          {error || actionError}
        </div>
      )}

      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((i) => (
            <div
              key={i}
              className="bg-white border border-slate-200 rounded-xl h-44 animate-pulse"
            />
          ))}
        </div>
      ) : visibleBookings.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
          <Ticket className="w-8 h-8 text-slate-400 mx-auto mb-3" />
          <h2 className="text-lg font-semibold text-slate-900 mb-1">No reservations yet</h2>
          <p className="text-sm text-slate-600 max-w-md mx-auto mb-6">
            {bookings.length === 0
              ? 'Search available routes and select your preferred seat to issue your first boarding pass.'
              : 'No bookings match the selected status filter.'}
          </p>
          <button
            type="button"
            onClick={onBrowseFlights}
            className="px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            Search Flights
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {visibleBookings.map((booking) => {
            const isCancelled = booking.status === 'cancelled';
            const isConfirming = confirmCancelId === booking.id;
            const isCancelling = cancellingId === booking.id;

            return (
              <article
                key={booking.id}
                className={`bg-white border rounded-xl overflow-hidden grid grid-cols-1 md:grid-cols-12 ${
                  isCancelled ? 'border-slate-200 opacity-80' : 'border-slate-200'
                }`}
              >
                {/* Main Boarding Pass Section */}
                <div className="md:col-span-8 p-6 flex flex-col justify-between gap-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 text-xs">
                      <span className="font-mono font-semibold text-slate-950">
                        {booking.flightNumber}
                      </span>
                      <span aria-hidden="true" className="text-slate-300">
                        ·
                      </span>
                      <span className="font-mono text-slate-600 tabular-nums">
                        {booking.departureDate} at {booking.departureTime}
                      </span>
                      <span aria-hidden="true" className="text-slate-300">
                        ·
                      </span>
                      <span className="capitalize text-slate-600">{booking.cabinClass}</span>
                    </div>

                    <span
                      className={`text-xs font-semibold ${
                        isCancelled ? 'text-red-700' : 'text-emerald-700'
                      }`}
                    >
                      {isCancelled ? 'Cancelled' : 'Confirmed'}
                    </span>
                  </div>

                  <div className="flex items-center gap-6">
                    <div className="font-mono text-3xl font-bold text-slate-950">
                      {booking.originCode}
                    </div>
                    <div className="flex-1 flex items-center gap-2">
                      <div className="h-[1px] flex-1 bg-slate-300" />
                      <Plane className="w-4 h-4 text-slate-500" />
                      <div className="h-[1px] flex-1 bg-slate-300" />
                    </div>
                    <div className="font-mono text-3xl font-bold text-slate-950">
                      {booking.destinationCode}
                    </div>
                  </div>

                  <dl className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-4 border-t border-slate-100 text-xs">
                    <div>
                      <dt className="text-slate-500">Passenger</dt>
                      <dd className="font-semibold text-slate-900 mt-0.5 truncate">
                        {booking.passengerName}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">Passport / ID</dt>
                      <dd className="font-mono font-medium text-slate-800 mt-0.5">
                        {booking.passportNumber}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-slate-500">Assigned Seat</dt>
                      <dd className="font-mono font-bold text-blue-700 text-sm mt-0.5">
                        {booking.seatNumber}
                      </dd>
                    </div>
                  </dl>
                </div>

                {/* Perforated Boarding Pass Stub */}
                <div className="md:col-span-4 bg-slate-50/70 p-6 border-t md:border-t-0 md:border-l border-dashed border-slate-300 flex flex-col justify-between gap-4">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="text-xs text-slate-500">Booking Reference</div>
                      <div className="font-mono text-xl font-bold tracking-widest text-slate-950 mt-0.5">
                        {booking.bookingReference}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-xs text-slate-500">Fare</div>
                      <div className="font-mono text-base font-semibold text-slate-950 tabular-nums mt-0.5">
                        {formatCurrency(booking.totalPrice)}
                      </div>
                    </div>
                  </div>

                  {!isCancelled ? (
                    <div className="pt-3 border-t border-slate-200/80">
                      {!isConfirming ? (
                        <button
                          type="button"
                          onClick={() => setConfirmCancelId(booking.id)}
                          className="w-full py-2 px-3 text-xs font-semibold text-red-700 bg-white border border-red-200 hover:bg-red-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                        >
                          Cancel Reservation
                        </button>
                      ) : (
                        <div className="space-y-2">
                          <p className="text-xs text-slate-700">
                            Release seat <span className="font-mono font-semibold">{booking.seatNumber}</span> and cancel this ticket?
                          </p>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              disabled={isCancelling}
                              onClick={() => void handleConfirmCancel(booking)}
                              className="flex-1 py-2 px-3 text-xs font-semibold text-white bg-red-700 hover:bg-red-800 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
                            >
                              {isCancelling ? 'Cancelling...' : 'Confirm Cancel'}
                            </button>
                            <button
                              type="button"
                              disabled={isCancelling}
                              onClick={() => setConfirmCancelId(null)}
                              className="py-2 px-3 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                            >
                              Keep
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="pt-3 border-t border-slate-200/80 text-xs text-slate-500">
                      Seat released back to flight inventory.
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, CheckCircle2, Lock, Plane, Ticket } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { bookFlightSeat, subscribeFlightSeats } from '../lib/firestoreService';
import {
  BUSINESS_COLS_LEFT,
  BUSINESS_COLS_RIGHT,
  BUSINESS_ROWS,
  ECONOMY_COLS_LEFT,
  ECONOMY_COLS_RIGHT,
  ECONOMY_ROWS,
  formatCurrency,
  formatDuration,
  VALIDATION,
  type Booking,
  type CabinClass,
  type Flight,
  type SeatReservation,
} from '../types/airline';

interface SeatBookingModalProps {
  flight: Flight;
  isPreview?: boolean;
  onClose: () => void;
  onBookingConfirmed: (booking: Booking) => void;
  onViewBookings: () => void;
}

export function SeatBookingModal({
  flight,
  isPreview = false,
  onClose,
  onBookingConfirmed,
  onViewBookings,
}: SeatBookingModalProps) {
  const { user, authBusy, signInWithGoogle } = useAuth();
  const [occupiedSeats, setOccupiedSeats] = useState<SeatReservation[]>([]);
  const [seatsLoading, setSeatsLoading] = useState(true);
  const [seatsError, setSeatsError] = useState<string | null>(null);

  const [selectedSeat, setSelectedSeat] = useState<string | null>(null);
  const [selectedCabin, setSelectedCabin] = useState<CabinClass>('economy');

  const [passengerName, setPassengerName] = useState(user?.displayName || '');
  const [passengerEmail, setPassengerEmail] = useState(user?.email || '');
  const [passportNumber, setPassportNumber] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmedBooking, setConfirmedBooking] = useState<Booking | null>(null);

  useEffect(() => {
    if (user) {
      setPassengerName((prev) => prev || user.displayName || '');
      setPassengerEmail((prev) => prev || user.email || '');
    }
  }, [user]);

  useEffect(() => {
    if (isPreview) {
      setOccupiedSeats([]);
      setSeatsLoading(false);
      setSeatsError(null);
      return;
    }
    setSeatsLoading(true);
    setSeatsError(null);
    const unsub = subscribeFlightSeats(
      flight.id,
      (seats) => {
        setOccupiedSeats(seats);
        setSeatsLoading(false);
      },
      (err) => {
        setSeatsError(err.message);
        setSeatsLoading(false);
      }
    );
    return unsub;
  }, [flight.id, isPreview]);

  const occupiedSet = useMemo(
    () => new Set(occupiedSeats.map((s) => s.seatNumber)),
    [occupiedSeats]
  );

  // If the currently selected seat gets claimed in real time by someone else, clear selection
  useEffect(() => {
    if (selectedSeat && occupiedSet.has(selectedSeat)) {
      setSelectedSeat(null);
      setFormError(`Seat ${selectedSeat} was just reserved. Please select another available seat.`);
    }
  }, [occupiedSet, selectedSeat]);

  const handleSeatClick = (seatNumber: string, cabin: CabinClass) => {
    if (occupiedSet.has(seatNumber)) return;
    setFormError(null);
    setSelectedSeat(seatNumber);
    setSelectedCabin(cabin);
  };

  const selectedFare =
    selectedCabin === 'business' ? flight.businessPrice : flight.economyPrice;

  const remainingSeatsCount = Math.max(0, flight.totalSeats - occupiedSet.size);

  const handleConfirmBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (isPreview) {
      setFormError(
        'This sample schedule has not been published to Firestore yet. Sign in with an administrator account and click "Publish Schedule" to enable live ticket booking.'
      );
      return;
    }
    if (!selectedSeat) {
      setFormError('Please select an available seat from the cabin map.');
      return;
    }

    const cleanName = passengerName.trim();
    const cleanEmail = passengerEmail.trim().toLowerCase();
    const cleanPassport = passportNumber.trim().toUpperCase();

    if (cleanName.length < 2 || cleanName.length > VALIDATION.MAX_PASSENGER_NAME) {
      setFormError('Please enter the passenger legal name (2–100 characters).');
      return;
    }
    if (!VALIDATION.EMAIL_PATTERN.test(cleanEmail)) {
      setFormError('Please enter a valid email address for your boarding pass.');
      return;
    }
    if (
      cleanPassport.length < VALIDATION.MIN_PASSPORT ||
      cleanPassport.length > VALIDATION.MAX_PASSPORT ||
      !VALIDATION.PASSPORT_PATTERN.test(cleanPassport)
    ) {
      setFormError('Passport / Travel ID must be 5–20 uppercase letters, digits, or hyphens.');
      return;
    }

    setSubmitting(true);
    setFormError(null);
    try {
      const created = await bookFlightSeat({
        user,
        flight,
        seatNumber: selectedSeat,
        cabinClass: selectedCabin,
        passengerName: cleanName,
        passengerEmail: cleanEmail,
        passportNumber: cleanPassport,
      });
      setConfirmedBooking(created);
      onBookingConfirmed(created);
    } catch (error) {
      let msg = error instanceof Error ? error.message : 'Unable to complete reservation.';
      try {
        const parsed = JSON.parse(msg) as { error?: string };
        if (parsed.error) msg = parsed.error;
      } catch {
        // Keep plain message
      }
      setFormError(msg);
    } finally {
      setSubmitting(false);
    }
  };

  // Boarding pass confirmation state
  if (confirmedBooking) {
    return (
      <section className="max-w-4xl mx-auto px-6 py-12">
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="bg-slate-950 text-white px-8 py-6 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="w-6 h-6 text-emerald-400 shrink-0" />
              <div>
                <h2 className="text-xl font-bold tracking-tight">Ticket Confirmed & Issued</h2>
                <p className="text-xs text-slate-300 mt-0.5">
                  Seat locked in real-time inventory · Electronic boarding pass ready
                </p>
              </div>
            </div>
            <div className="text-right">
              <div className="text-xs text-slate-400">Booking Reference (PNR)</div>
              <div className="font-mono text-2xl font-bold tracking-widest text-white">
                {confirmedBooking.bookingReference}
              </div>
            </div>
          </div>

          <div className="p-8 grid grid-cols-1 md:grid-cols-12 gap-8">
            <div className="md:col-span-8 space-y-6">
              <div className="flex items-center justify-between pb-6 border-b border-slate-200">
                <div>
                  <div className="font-mono text-3xl font-bold text-slate-950">
                    {confirmedBooking.originCode}
                  </div>
                  <div className="text-sm text-slate-600">{flight.originCity}</div>
                </div>
                <div className="flex-1 px-6 flex flex-col items-center">
                  <span className="font-mono text-xs text-slate-500 mb-1">
                    {confirmedBooking.flightNumber} · {formatDuration(flight.durationMinutes)}
                  </span>
                  <div className="w-full flex items-center gap-2">
                    <div className="h-[1px] flex-1 bg-slate-300" />
                    <Plane className="w-4 h-4 text-blue-700" />
                    <div className="h-[1px] flex-1 bg-slate-300" />
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-mono text-3xl font-bold text-slate-950">
                    {confirmedBooking.destinationCode}
                  </div>
                  <div className="text-sm text-slate-600">{flight.destinationCity}</div>
                </div>
              </div>

              <dl className="grid grid-cols-2 sm:grid-cols-4 gap-5 text-sm">
                <div>
                  <dt className="text-xs text-slate-500">Passenger</dt>
                  <dd className="font-semibold text-slate-950 mt-0.5">
                    {confirmedBooking.passengerName}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Travel Document</dt>
                  <dd className="font-mono font-medium text-slate-900 mt-0.5">
                    {confirmedBooking.passportNumber}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Departure</dt>
                  <dd className="font-mono font-medium text-slate-900 tabular-nums mt-0.5">
                    {confirmedBooking.departureDate} · {confirmedBooking.departureTime}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Gate / Aircraft</dt>
                  <dd className="font-mono font-medium text-slate-900 mt-0.5">
                    {flight.gate} · {flight.aircraft}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="md:col-span-4 md:border-l md:border-dashed md:border-slate-300 md:pl-8 flex flex-col justify-between gap-6">
              <div className="space-y-4">
                <div>
                  <div className="text-xs text-slate-500">Assigned Seat</div>
                  <div className="font-mono text-3xl font-bold text-blue-700">
                    {confirmedBooking.seatNumber}
                  </div>
                  <div className="text-xs font-medium text-slate-600 capitalize">
                    {confirmedBooking.cabinClass} Cabin
                  </div>
                </div>
                <div className="pt-4 border-t border-slate-100">
                  <div className="text-xs text-slate-500">Total Paid</div>
                  <div className="font-mono text-xl font-bold text-slate-950 tabular-nums">
                    {formatCurrency(confirmedBooking.totalPrice)}
                  </div>
                </div>
              </div>

              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={onViewBookings}
                  className="w-full px-4 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                >
                  Open My Bookings
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="w-full px-4 py-2.5 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                >
                  Return to Flight Search
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="max-w-7xl mx-auto px-6 py-10">
      {/* Back navigation header */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-slate-200 mb-8">
        <div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 hover:text-blue-700 mb-2 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Flight Timetable
          </button>
          <h1 className="text-2xl font-bold tracking-tight text-slate-950">
            Select Seat · {flight.originCode} to {flight.destinationCode}
          </h1>
          <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-600">
            <span className="font-mono font-semibold text-slate-900">{flight.flightNumber}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">{flight.departureDate}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {flight.departureTime} – {flight.arrivalTime}
            </span>
            <span aria-hidden="true">·</span>
            <span>{flight.aircraft}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono">Gate {flight.gate}</span>
          </div>
        </div>

        <div className="text-left sm:text-right">
          <div className="text-xs text-slate-500">Live Cabin Inventory</div>
          <div className="font-mono text-lg font-semibold text-slate-950 tabular-nums">
            {remainingSeatsCount} / {flight.totalSeats} seats open
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column (7 cols): Interactive Aircraft Cabin Seat Map */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-slate-100 mb-6">
            <div>
              <h2 className="text-base font-bold text-slate-950">Cabin Seat Map</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Click any open seat to assign it to your reservation
              </p>
            </div>

            {/* Clean Seat Legend */}
            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3.5 h-3.5 rounded border border-slate-300 bg-white inline-block" />
                Available
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3.5 h-3.5 rounded border border-slate-700 bg-slate-900 inline-block" />
                Business
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3.5 h-3.5 rounded bg-blue-700 inline-block" />
                Selected
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3.5 h-3.5 rounded bg-slate-200 inline-block" />
                Occupied
              </span>
            </div>
          </div>

          {seatsError && (
            <div className="mb-5 p-3.5 bg-red-50 border border-red-200 rounded-lg text-xs text-red-800">
              {seatsError}
            </div>
          )}

          {seatsLoading ? (
            <div className="py-16 text-center text-sm text-slate-500">
              Loading live seat availability...
            </div>
          ) : (
            <div className="max-w-md mx-auto">
              {/* Fuselage Nose Indicator */}
              <div className="text-center pb-5 mb-5 border-b border-slate-100">
                <div className="inline-flex items-center gap-2 text-xs font-mono text-slate-500">
                  <Plane className="w-4 h-4 text-slate-400" />
                  <span>FRONT OF AIRCRAFT</span>
                </div>
              </div>

              {/* Business Cabin: Rows 1–2 (2–2 layout) */}
              <div className="mb-8">
                <div className="flex items-center justify-between text-xs mb-3">
                  <span className="font-semibold text-slate-900">Business Cabin · Rows 1–2</span>
                  <span className="font-mono font-semibold text-slate-700 tabular-nums">
                    {formatCurrency(flight.businessPrice)}
                  </span>
                </div>

                <div className="space-y-2.5">
                  {BUSINESS_ROWS.map((row) => (
                    <div key={row} className="grid grid-cols-5 gap-2.5 items-center">
                      {BUSINESS_COLS_LEFT.map((col) => {
                        const seatId = `${row}${col}`;
                        const isOccupied = occupiedSet.has(seatId);
                        const isSelected = selectedSeat === seatId;
                        return (
                          <button
                            key={seatId}
                            type="button"
                            disabled={isOccupied}
                            onClick={() => handleSeatClick(seatId, 'business')}
                            aria-label={`Seat ${seatId}, Business Class, ${
                              isOccupied ? 'Occupied' : isSelected ? 'Selected' : 'Available'
                            }`}
                            className={`h-12 rounded-lg font-mono text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 ${
                              isOccupied
                                ? 'bg-slate-200 text-slate-400 cursor-not-allowed line-through'
                                : isSelected
                                ? 'bg-blue-700 text-white ring-2 ring-blue-700 ring-offset-2'
                                : 'bg-slate-900 text-white hover:bg-blue-800'
                            }`}
                          >
                            {seatId}
                          </button>
                        );
                      })}

                      <div className="text-center font-mono text-xs text-slate-400 select-none">
                        {row}
                      </div>

                      {BUSINESS_COLS_RIGHT.map((col) => {
                        const seatId = `${row}${col}`;
                        const isOccupied = occupiedSet.has(seatId);
                        const isSelected = selectedSeat === seatId;
                        return (
                          <button
                            key={seatId}
                            type="button"
                            disabled={isOccupied}
                            onClick={() => handleSeatClick(seatId, 'business')}
                            aria-label={`Seat ${seatId}, Business Class, ${
                              isOccupied ? 'Occupied' : isSelected ? 'Selected' : 'Available'
                            }`}
                            className={`h-12 rounded-lg font-mono text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 ${
                              isOccupied
                                ? 'bg-slate-200 text-slate-400 cursor-not-allowed line-through'
                                : isSelected
                                ? 'bg-blue-700 text-white ring-2 ring-blue-700 ring-offset-2'
                                : 'bg-slate-900 text-white hover:bg-blue-800'
                            }`}
                          >
                            {seatId}
                          </button>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>

              {/* Cabin Divider */}
              <div className="flex items-center gap-3 my-6">
                <div className="h-[1px] flex-1 bg-slate-200" />
                <span className="text-[11px] font-mono text-slate-400">EXIT ROW</span>
                <div className="h-[1px] flex-1 bg-slate-200" />
              </div>

              {/* Economy Cabin: Rows 3–10 (3–3 layout) */}
              <div>
                <div className="flex items-center justify-between text-xs mb-3">
                  <span className="font-semibold text-slate-900">Economy Cabin · Rows 3–10</span>
                  <span className="font-mono font-semibold text-slate-700 tabular-nums">
                    {formatCurrency(flight.economyPrice)}
                  </span>
                </div>

                {/* Column Header Letters */}
                <div className="grid grid-cols-7 gap-2 text-center font-mono text-[11px] text-slate-400 mb-2">
                  <span>A</span>
                  <span>B</span>
                  <span>C</span>
                  <span />
                  <span>D</span>
                  <span>E</span>
                  <span>F</span>
                </div>

                <div className="space-y-2">
                  {ECONOMY_ROWS.map((row) => (
                    <div key={row} className="grid grid-cols-7 gap-2 items-center">
                      {ECONOMY_COLS_LEFT.map((col) => {
                        const seatId = `${row}${col}`;
                        const isOccupied = occupiedSet.has(seatId);
                        const isSelected = selectedSeat === seatId;
                        return (
                          <button
                            key={seatId}
                            type="button"
                            disabled={isOccupied}
                            onClick={() => handleSeatClick(seatId, 'economy')}
                            aria-label={`Seat ${seatId}, Economy Class, ${
                              isOccupied ? 'Occupied' : isSelected ? 'Selected' : 'Available'
                            }`}
                            className={`h-10 rounded-md font-mono text-xs font-medium transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 ${
                              isOccupied
                                ? 'bg-slate-200 text-slate-400 cursor-not-allowed line-through'
                                : isSelected
                                ? 'bg-blue-700 text-white ring-2 ring-blue-700 ring-offset-1'
                                : 'bg-white border border-slate-300 text-slate-800 hover:border-blue-700 hover:text-blue-700'
                            }`}
                          >
                            {seatId}
                          </button>
                        );
                      })}

                      <div className="text-center font-mono text-xs text-slate-400 select-none">
                        {row}
                      </div>

                      {ECONOMY_COLS_RIGHT.map((col) => {
                        const seatId = `${row}${col}`;
                        const isOccupied = occupiedSet.has(seatId);
                        const isSelected = selectedSeat === seatId;
                        return (
                          <button
                            key={seatId}
                            type="button"
                            disabled={isOccupied}
                            onClick={() => handleSeatClick(seatId, 'economy')}
                            aria-label={`Seat ${seatId}, Economy Class, ${
                              isOccupied ? 'Occupied' : isSelected ? 'Selected' : 'Available'
                            }`}
                            className={`h-10 rounded-md font-mono text-xs font-medium transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 ${
                              isOccupied
                                ? 'bg-slate-200 text-slate-400 cursor-not-allowed line-through'
                                : isSelected
                                ? 'bg-blue-700 text-white ring-2 ring-blue-700 ring-offset-1'
                                : 'bg-white border border-slate-300 text-slate-800 hover:border-blue-700 hover:text-blue-700'
                            }`}
                          >
                            {seatId}
                          </button>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right Column (5 cols): Contiguous Passenger Details & Fare Summary */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 sm:p-8 lg:sticky lg:top-24">
          <h2 className="text-base font-bold text-slate-950 pb-4 border-b border-slate-100 mb-5">
            Reservation Summary
          </h2>

          {/* Selected Seat & Fare Breakdown */}
          <div className="space-y-3 pb-5 border-b border-slate-100 mb-6 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-slate-600">Selected Seat</span>
              <span className="font-mono font-semibold text-slate-950">
                {selectedSeat ? `${selectedSeat} · ${selectedCabin === 'business' ? 'Business' : 'Economy'}` : 'None selected'}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-600">Route</span>
              <span className="font-mono font-medium text-slate-900">
                {flight.originCode} → {flight.destinationCode}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-600">Taxes & Airport Fees</span>
              <span className="text-slate-600">Included</span>
            </div>
            <div className="flex items-center justify-between pt-3 border-t border-slate-100">
              <span className="font-semibold text-slate-950">Total Fare</span>
              <span className="font-mono text-xl font-bold text-slate-950 tabular-nums">
                {selectedSeat ? formatCurrency(selectedFare) : '—'}
              </span>
            </div>
          </div>

          {!user ? (
            <div className="space-y-4">
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-700">
                <div className="flex items-center gap-2 font-semibold text-slate-900 mb-1">
                  <Lock className="w-4 h-4 text-blue-700" />
                  Sign in to issue your ticket
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Sign in with your Google account to lock seat{' '}
                  <span className="font-mono font-semibold">{selectedSeat || 'of your choice'}</span>{' '}
                  and store your electronic boarding pass securely.
                </p>
              </div>
              <button
                type="button"
                disabled={authBusy}
                onClick={() => void signInWithGoogle()}
                className="w-full py-3 px-4 text-sm font-semibold text-white bg-slate-950 hover:bg-blue-700 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
              >
                {authBusy ? 'Signing In...' : 'Sign In with Google to Book'}
              </button>
            </div>
          ) : (
            <form onSubmit={handleConfirmBooking} className="space-y-4">
              <div>
                <label
                  htmlFor="booking-name"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Passenger Full Legal Name
                </label>
                <input
                  id="booking-name"
                  type="text"
                  required
                  maxLength={VALIDATION.MAX_PASSENGER_NAME}
                  value={passengerName}
                  onChange={(e) => setPassengerName(e.target.value)}
                  placeholder="As printed on government ID"
                  className="w-full h-11 px-3.5 text-sm text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-700 focus:bg-white"
                />
              </div>

              <div>
                <label
                  htmlFor="booking-email"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Confirmation Email
                </label>
                <input
                  id="booking-email"
                  type="email"
                  required
                  maxLength={VALIDATION.MAX_EMAIL}
                  value={passengerEmail}
                  onChange={(e) => setPassengerEmail(e.target.value)}
                  placeholder="passenger@domain.com"
                  className="w-full h-11 px-3.5 text-sm text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-700 focus:bg-white"
                />
              </div>

              <div>
                <label
                  htmlFor="booking-passport"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Passport or National Travel ID
                </label>
                <input
                  id="booking-passport"
                  type="text"
                  required
                  minLength={VALIDATION.MIN_PASSPORT}
                  maxLength={VALIDATION.MAX_PASSPORT}
                  value={passportNumber}
                  onChange={(e) => setPassportNumber(e.target.value.toUpperCase())}
                  placeholder="e.g. P9048271A"
                  className="w-full h-11 px-3.5 font-mono text-sm uppercase text-slate-900 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-700 focus:bg-white"
                />
              </div>

              {formError && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-800">
                  {formError}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting || !selectedSeat}
                className="w-full py-3 px-4 inline-flex items-center justify-center gap-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:bg-slate-200 disabled:text-slate-500 rounded-lg transition-colors cursor-pointer disabled:cursor-not-allowed"
              >
                <Ticket className="w-4 h-4 shrink-0" />
                <span>
                  {submitting
                    ? 'Issuing Boarding Pass...'
                    : selectedSeat
                    ? `Confirm Seat ${selectedSeat} · ${formatCurrency(selectedFare)}`
                    : 'Select a Seat to Continue'}
                </span>
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}

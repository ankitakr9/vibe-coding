import React, { useEffect, useMemo, useState } from 'react';
import { Database, Lock, Pencil, Plus, ShieldAlert, Trash2, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import {
  cancelBooking,
  createFlight,
  deleteFlight,
  fetchAllBookingsAdmin,
  fetchAllFlightsAdmin,
  seedInitialFlights,
  updateFlight,
} from '../lib/firestoreService';
import {
  AIRPORTS,
  formatCurrency,
  formatDuration,
  getOffsetDateISO,
  VALIDATION,
  type Booking,
  type Flight,
  type FlightInput,
  type FlightStatus,
  type FlightVisibility,
} from '../types/airline';

interface AdminDashboardProps {
  onScheduleMutated: () => Promise<void>;
}

function emptyFlightForm(): FlightInput {
  return {
    flightNumber: 'MA901',
    originCode: 'JFK',
    originCity: 'New York',
    destinationCode: 'LHR',
    destinationCity: 'London',
    departureDate: getOffsetDateISO(2),
    departureTime: '14:30',
    arrivalTime: '21:45',
    durationMinutes: 435,
    aircraft: 'Airbus A350-900',
    gate: 'B12',
    economyPrice: 520,
    businessPrice: 1850,
    totalSeats: VALIDATION.CABIN_TOTAL_SEATS,
    availableSeats: VALIDATION.CABIN_TOTAL_SEATS,
    status: 'scheduled',
    visibility: 'public',
  };
}

export function AdminDashboard({ onScheduleMutated }: AdminDashboardProps) {
  const { user, isAdmin, authBusy, signInWithGoogle } = useAuth();
  const [activeTab, setActiveTab] = useState<'flights' | 'reservations'>('flights');

  const [flights, setFlights] = useState<Flight[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [editingFlightId, setEditingFlightId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [formState, setFormState] = useState<FlightInput>(emptyFlightForm);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [seeding, setSeeding] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [cancellingBookingId, setCancellingBookingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadAdminData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [allFlights, allBookings] = await Promise.all([
        fetchAllFlightsAdmin(),
        fetchAllBookingsAdmin(),
      ]);
      setFlights(allFlights);
      setBookings(allBookings);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load operations data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAdmin) {
      void loadAdminData();
    } else {
      setLoading(false);
    }
  }, [isAdmin]);

  const metrics = useMemo(() => {
    const activeFlights = flights.filter((f) => f.status !== 'cancelled').length;
    const openSeats = flights
      .filter((f) => f.status !== 'cancelled')
      .reduce((acc, f) => acc + f.availableSeats, 0);
    const confirmedBookings = bookings.filter((b) => b.status === 'confirmed');
    const revenue = confirmedBookings.reduce((acc, b) => acc + b.totalPrice, 0);
    return {
      activeFlights,
      openSeats,
      confirmedCount: confirmedBookings.length,
      revenue,
    };
  }, [flights, bookings]);

  const handleOpenCreate = () => {
    setEditingFlightId(null);
    setFormState(emptyFlightForm());
    setFormError(null);
    setShowForm(true);
  };

  const handleOpenEdit = (flight: Flight) => {
    setEditingFlightId(flight.id);
    setFormState({
      flightNumber: flight.flightNumber,
      originCode: flight.originCode,
      originCity: flight.originCity,
      destinationCode: flight.destinationCode,
      destinationCity: flight.destinationCity,
      departureDate: flight.departureDate,
      departureTime: flight.departureTime,
      arrivalTime: flight.arrivalTime,
      durationMinutes: flight.durationMinutes,
      aircraft: flight.aircraft,
      gate: flight.gate,
      economyPrice: flight.economyPrice,
      businessPrice: flight.businessPrice,
      totalSeats: flight.totalSeats,
      availableSeats: flight.availableSeats,
      status: flight.status,
      visibility: flight.visibility,
    });
    setFormError(null);
    setShowForm(true);
  };

  const handleAirportSelect = (field: 'origin' | 'destination', code: string) => {
    const found = AIRPORTS.find((a) => a.code === code);
    if (field === 'origin') {
      setFormState((prev) => ({
        ...prev,
        originCode: code,
        originCity: found?.city || prev.originCity,
      }));
    } else {
      setFormState((prev) => ({
        ...prev,
        destinationCode: code,
        destinationCity: found?.city || prev.destinationCity,
      }));
    }
  };

  const handleSubmitFlight = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFormError(null);
    setFeedback(null);
    try {
      if (editingFlightId) {
        await updateFlight(editingFlightId, formState);
        setFeedback(`Updated flight ${formState.flightNumber.toUpperCase()}.`);
      } else {
        await createFlight(formState);
        setFeedback(`Created flight ${formState.flightNumber.toUpperCase()}.`);
      }
      setShowForm(false);
      await loadAdminData();
      await onScheduleMutated();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save flight.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteFlight = async (flightId: string) => {
    setDeletingId(flightId);
    setFeedback(null);
    try {
      await deleteFlight(flightId);
      setConfirmDeleteId(null);
      setFeedback('Flight removed from schedule.');
      await loadAdminData();
      await onScheduleMutated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete flight.');
    } finally {
      setDeletingId(null);
    }
  };

  const handleSeedSchedule = async () => {
    setSeeding(true);
    setFeedback(null);
    setError(null);
    try {
      const count = await seedInitialFlights();
      setFeedback(`Published ${count} scheduled flights.`);
      await loadAdminData();
      await onScheduleMutated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to publish sample schedule.');
    } finally {
      setSeeding(false);
    }
  };

  const handleAdminCancelBooking = async (booking: Booking) => {
    setCancellingBookingId(booking.id);
    setFeedback(null);
    try {
      await cancelBooking(booking);
      setFeedback(`Cancelled reservation ${booking.bookingReference} and released seat ${booking.seatNumber}.`);
      await loadAdminData();
      await onScheduleMutated();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to cancel reservation.');
    } finally {
      setCancellingBookingId(null);
    }
  };

  if (!user) {
    return (
      <section className="max-w-3xl mx-auto px-6 py-20 text-center">
        <div className="bg-white border border-slate-200 rounded-xl p-10">
          <Lock className="w-8 h-8 text-slate-400 mx-auto mb-3" />
          <h1 className="text-2xl font-bold text-slate-950 mb-2">
            Flight Operations Administration
          </h1>
          <p className="text-sm text-slate-600 max-w-md mx-auto mb-6">
            Sign in with an authorized administrator Google account to manage flight routes,
            pricing, gate assignments, and passenger reservations.
          </p>
          <button
            type="button"
            disabled={authBusy}
            onClick={() => void signInWithGoogle()}
            className="px-5 py-2.5 text-sm font-semibold text-white bg-slate-950 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50"
          >
            {authBusy ? 'Signing In...' : 'Sign In as Administrator'}
          </button>
        </div>
      </section>
    );
  }

  if (!isAdmin) {
    return (
      <section className="max-w-3xl mx-auto px-6 py-20 text-center">
        <div className="bg-white border border-slate-200 rounded-xl p-10">
          <ShieldAlert className="w-8 h-8 text-amber-600 mx-auto mb-3" />
          <h1 className="text-2xl font-bold text-slate-950 mb-2">Administrator Access Required</h1>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            Your account ({user.email}) is registered as a standard passenger. Flight schedule
            creation and operations controls are restricted to verified administrators.
          </p>
        </div>
      </section>
    );
  }

  return (
    <section className="max-w-7xl mx-auto px-6 py-10">
      {/* Operations Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-slate-200 mb-8">
        <div>
          <p className="text-xs font-medium text-slate-500 mb-1">
            Operations / Schedule & Manifest Management
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-slate-950">
            Flight Operations Console
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={seeding}
            onClick={() => void handleSeedSchedule()}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer disabled:opacity-50"
          >
            <Database className="w-3.5 h-3.5 text-slate-500" />
            <span>{seeding ? 'Publishing...' : 'Load Sample Schedule'}</span>
          </button>

          <button
            type="button"
            onClick={handleOpenCreate}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Flight</span>
          </button>
        </div>
      </div>

      {/* 4-Column Flat KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-slate-200 rounded-xl divide-y lg:divide-y-0 lg:divide-x divide-slate-200 mb-8">
        <div className="p-5">
          <div className="text-xs text-slate-500">Active Flights</div>
          <div className="font-mono text-2xl font-bold text-slate-950 tabular-nums mt-1">
            {metrics.activeFlights}
          </div>
        </div>
        <div className="p-5">
          <div className="text-xs text-slate-500">Open Seat Inventory</div>
          <div className="font-mono text-2xl font-bold text-slate-950 tabular-nums mt-1">
            {metrics.openSeats}
          </div>
        </div>
        <div className="p-5">
          <div className="text-xs text-slate-500">Confirmed Reservations</div>
          <div className="font-mono text-2xl font-bold text-slate-950 tabular-nums mt-1">
            {metrics.confirmedCount}
          </div>
        </div>
        <div className="p-5">
          <div className="text-xs text-slate-500">Confirmed Ticket Revenue</div>
          <div className="font-mono text-2xl font-bold text-slate-950 tabular-nums mt-1">
            {formatCurrency(metrics.revenue)}
          </div>
        </div>
      </div>

      {feedback && (
        <div className="mb-6 p-3.5 bg-emerald-50 border border-emerald-200 rounded-lg text-xs font-medium text-emerald-800">
          {feedback}
        </div>
      )}

      {error && (
        <div className="mb-6 p-3.5 bg-red-50 border border-red-200 rounded-lg text-xs font-medium text-red-800">
          {error}
        </div>
      )}

      {/* Segmented Workspace Tabs */}
      <div className="flex items-center justify-between gap-4 mb-5">
        <div className="inline-flex items-center p-1 bg-slate-100 rounded-lg">
          <button
            type="button"
            onClick={() => setActiveTab('flights')}
            className={`px-4 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'flights'
                ? 'bg-white text-slate-950 shadow-xs'
                : 'text-slate-600 hover:text-slate-950'
            }`}
          >
            Flight Schedule ({flights.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('reservations')}
            className={`px-4 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'reservations'
                ? 'bg-white text-slate-950 shadow-xs'
                : 'text-slate-600 hover:text-slate-950'
            }`}
          >
            Passenger Reservations ({bookings.length})
          </button>
        </div>
      </div>

      {/* Create / Edit Flight Panel */}
      {showForm && (
        <div className="mb-8 bg-white border border-slate-300 rounded-xl p-6">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-5">
            <h2 className="text-base font-bold text-slate-950">
              {editingFlightId ? `Edit Flight ${formState.flightNumber}` : 'Create Scheduled Flight'}
            </h2>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              aria-label="Close form"
              className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <form onSubmit={handleSubmitFlight} className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Flight Number
                </label>
                <input
                  type="text"
                  required
                  value={formState.flightNumber}
                  onChange={(e) =>
                    setFormState({ ...formState, flightNumber: e.target.value.toUpperCase() })
                  }
                  placeholder="MA402"
                  className="w-full h-10 px-3 font-mono text-sm uppercase bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-700 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Origin Airport
                </label>
                <select
                  value={formState.originCode}
                  onChange={(e) => handleAirportSelect('origin', e.target.value)}
                  className="w-full h-10 px-3 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-700 focus:bg-white"
                >
                  {AIRPORTS.map((a) => (
                    <option key={a.code} value={a.code}>
                      {a.code} — {a.city}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Destination Airport
                </label>
                <select
                  value={formState.destinationCode}
                  onChange={(e) => handleAirportSelect('destination', e.target.value)}
                  className="w-full h-10 px-3 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-700 focus:bg-white"
                >
                  {AIRPORTS.map((a) => (
                    <option key={a.code} value={a.code}>
                      {a.code} — {a.city}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Departure Date
                </label>
                <input
                  type="date"
                  required
                  value={formState.departureDate}
                  onChange={(e) => setFormState({ ...formState, departureDate: e.target.value })}
                  className="w-full h-10 px-3 font-mono text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-700 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Departure Time (24h)
                </label>
                <input
                  type="time"
                  required
                  value={formState.departureTime}
                  onChange={(e) => setFormState({ ...formState, departureTime: e.target.value })}
                  className="w-full h-10 px-3 font-mono text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-700 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Arrival Time (24h)
                </label>
                <input
                  type="time"
                  required
                  value={formState.arrivalTime}
                  onChange={(e) => setFormState({ ...formState, arrivalTime: e.target.value })}
                  className="w-full h-10 px-3 font-mono text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-700 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Duration (Minutes)
                </label>
                <input
                  type="number"
                  required
                  min={30}
                  max={1440}
                  value={formState.durationMinutes}
                  onChange={(e) =>
                    setFormState({ ...formState, durationMinutes: Number(e.target.value) })
                  }
                  className="w-full h-10 px-3 font-mono text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-700 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Gate</label>
                <input
                  type="text"
                  required
                  maxLength={10}
                  value={formState.gate}
                  onChange={(e) =>
                    setFormState({ ...formState, gate: e.target.value.toUpperCase() })
                  }
                  className="w-full h-10 px-3 font-mono text-sm uppercase bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-700 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Aircraft</label>
                <input
                  type="text"
                  required
                  maxLength={60}
                  value={formState.aircraft}
                  onChange={(e) => setFormState({ ...formState, aircraft: e.target.value })}
                  className="w-full h-10 px-3 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-700 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Economy Fare (USD)
                </label>
                <input
                  type="number"
                  required
                  min={50}
                  max={10000}
                  value={formState.economyPrice}
                  onChange={(e) =>
                    setFormState({ ...formState, economyPrice: Number(e.target.value) })
                  }
                  className="w-full h-10 px-3 font-mono text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-700 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Business Fare (USD)
                </label>
                <input
                  type="number"
                  required
                  min={100}
                  max={25000}
                  value={formState.businessPrice}
                  onChange={(e) =>
                    setFormState({ ...formState, businessPrice: Number(e.target.value) })
                  }
                  className="w-full h-10 px-3 font-mono text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-700 focus:bg-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Operational Status
                </label>
                <select
                  value={formState.status}
                  onChange={(e) =>
                    setFormState({ ...formState, status: e.target.value as FlightStatus })
                  }
                  className="w-full h-10 px-3 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-700 focus:bg-white"
                >
                  <option value="scheduled">Scheduled (On Time)</option>
                  <option value="boarding">Boarding</option>
                  <option value="delayed">Delayed</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Visibility
                </label>
                <select
                  value={formState.visibility}
                  onChange={(e) =>
                    setFormState({ ...formState, visibility: e.target.value as FlightVisibility })
                  }
                  className="w-full h-10 px-3 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-700 focus:bg-white"
                >
                  <option value="public">Public (Bookable)</option>
                  <option value="draft">Draft (Hidden)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Available Seats (of {formState.totalSeats})
                </label>
                <input
                  type="number"
                  required
                  min={0}
                  max={formState.totalSeats}
                  value={formState.availableSeats}
                  onChange={(e) =>
                    setFormState({ ...formState, availableSeats: Number(e.target.value) })
                  }
                  className="w-full h-10 px-3 font-mono text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:border-blue-700 focus:bg-white"
                />
              </div>
            </div>

            {formError && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-800">
                {formError}
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors cursor-pointer disabled:opacity-50"
              >
                {saving
                  ? 'Saving...'
                  : editingFlightId
                  ? 'Save Schedule Changes'
                  : 'Create Flight'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* High-Density Data Tables */}
      {loading ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-500">
          Loading flight operations records...
        </div>
      ) : activeTab === 'flights' ? (
        <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[880px]">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500 bg-slate-50/70">
                <th className="py-3 px-4">Flight</th>
                <th className="py-3 px-4">Route</th>
                <th className="py-3 px-4">Schedule</th>
                <th className="py-3 px-4">Aircraft / Gate</th>
                <th className="py-3 px-4 text-right">Seats Open</th>
                <th className="py-3 px-4 text-right">Econ / Bus</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {flights.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-500">
                    No flights configured yet. Click &ldquo;Load Sample Schedule&rdquo; or &ldquo;Add
                    Flight&rdquo; above.
                  </td>
                </tr>
              ) : (
                flights.map((f) => (
                  <tr key={f.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 px-4 font-mono font-semibold text-slate-950 whitespace-nowrap">
                      {f.flightNumber}
                      {f.visibility === 'draft' && (
                        <span className="ml-2 text-[11px] font-sans font-normal text-slate-400">
                          Draft
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className="font-mono font-semibold text-slate-900">
                        {f.originCode} → {f.destinationCode}
                      </span>
                      <div className="text-xs text-slate-500">
                        {f.originCity} to {f.destinationCity}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap">
                      <div>{f.departureDate}</div>
                      <div className="text-slate-500">
                        {f.departureTime} – {f.arrivalTime} ({formatDuration(f.durationMinutes)})
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-700 whitespace-nowrap">
                      <div>{f.aircraft}</div>
                      <div className="font-mono text-slate-500">Gate {f.gate}</div>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-xs font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                      {f.availableSeats} / {f.totalSeats}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-xs text-slate-900 tabular-nums whitespace-nowrap">
                      {formatCurrency(f.economyPrice)} / {formatCurrency(f.businessPrice)}
                    </td>
                    <td className="py-3.5 px-4 text-xs font-semibold capitalize whitespace-nowrap">
                      <span
                        className={
                          f.status === 'scheduled'
                            ? 'text-emerald-700'
                            : f.status === 'boarding'
                            ? 'text-blue-700'
                            : f.status === 'delayed'
                            ? 'text-amber-700'
                            : 'text-red-700'
                        }
                      >
                        {f.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      {confirmDeleteId === f.id ? (
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            disabled={deletingId === f.id}
                            onClick={() => void handleDeleteFlight(f.id)}
                            className="px-2.5 py-1 text-xs font-semibold text-white bg-red-700 hover:bg-red-800 rounded cursor-pointer"
                          >
                            {deletingId === f.id ? 'Removing...' : 'Confirm'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2 py-1 text-xs text-slate-600 hover:text-slate-900 cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(f)}
                            aria-label={`Edit flight ${f.flightNumber}`}
                            className="p-2 text-slate-500 hover:text-blue-700 rounded-lg cursor-pointer"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(f.id)}
                            aria-label={`Delete flight ${f.flightNumber}`}
                            className="p-2 text-slate-500 hover:text-red-700 rounded-lg cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[840px]">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500 bg-slate-50/70">
                <th className="py-3 px-4">PNR</th>
                <th className="py-3 px-4">Passenger</th>
                <th className="py-3 px-4">Flight & Route</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Seat / Cabin</th>
                <th className="py-3 px-4 text-right">Fare</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {bookings.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-500">
                    No passenger bookings have been issued yet.
                  </td>
                </tr>
              ) : (
                bookings.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 px-4 font-mono font-semibold text-slate-950 whitespace-nowrap">
                      {b.bookingReference}
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-medium text-slate-900">{b.passengerName}</div>
                      <div className="text-xs text-slate-500">
                        {b.passengerEmail} · <span className="font-mono">{b.passportNumber}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs text-slate-800 whitespace-nowrap">
                      {b.flightNumber} · {b.originCode} → {b.destinationCode}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap">
                      {b.departureDate} {b.departureTime}
                    </td>
                    <td className="py-3.5 px-4 text-xs whitespace-nowrap">
                      <span className="font-mono font-semibold text-blue-700">{b.seatNumber}</span>
                      <span className="ml-1.5 text-slate-500 capitalize">{b.cabinClass}</span>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-xs font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                      {formatCurrency(b.totalPrice)}
                    </td>
                    <td className="py-3.5 px-4 text-xs font-semibold capitalize whitespace-nowrap">
                      <span
                        className={
                          b.status === 'confirmed' ? 'text-emerald-700' : 'text-red-700'
                        }
                      >
                        {b.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      {b.status === 'confirmed' ? (
                        <button
                          type="button"
                          disabled={cancellingBookingId === b.id}
                          onClick={() => void handleAdminCancelBooking(b)}
                          className="text-xs font-semibold text-red-700 hover:underline cursor-pointer disabled:opacity-50"
                        >
                          {cancellingBookingId === b.id ? 'Cancelling...' : 'Cancel Ticket'}
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400">—</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

import { useCallback, useEffect, useMemo, useState } from 'react';
import { AdminDashboard } from './components/AdminDashboard';
import { CabinExperienceSection } from './components/CabinExperienceSection';
import { ErrorBoundary } from './components/ErrorBoundary';
import { FlightList } from './components/FlightList';
import { FlightSearchHero, type SearchFilters } from './components/FlightSearchHero';
import { MyBookingsView } from './components/MyBookingsView';
import { Navbar, type AppView } from './components/Navbar';
import { SeatBookingModal } from './components/SeatBookingModal';
import { AuthProvider, useAuth } from './context/AuthContext';
import {
  fetchPublicFlights,
  fetchUserBookings,
  seedInitialFlights,
} from './lib/firestoreService';
import { getPreviewFlights, type Booking, type Flight } from './types/airline';

const INITIAL_FILTERS: SearchFilters = {
  origin: '',
  destination: '',
  date: '',
  cabin: 'all',
};

function MeridianAirShell() {
  const { user, authReady, isAdmin, authError, clearAuthError } = useAuth();
  const [activeView, setActiveView] = useState<AppView>('flights');
  const [filters, setFilters] = useState<SearchFilters>(INITIAL_FILTERS);

  const [flights, setFlights] = useState<Flight[]>([]);
  const [flightsLoading, setFlightsLoading] = useState(true);
  const [flightsError, setFlightsError] = useState<string | null>(null);

  const [bookings, setBookings] = useState<Booking[]>([]);
  const [bookingsLoading, setBookingsLoading] = useState(false);
  const [bookingsError, setBookingsError] = useState<string | null>(null);

  const [selectedFlight, setSelectedFlight] = useState<Flight | null>(null);
  const [seeding, setSeeding] = useState(false);

  const previewFlights = useMemo(() => getPreviewFlights(), []);
  const isPreviewSchedule = !flightsLoading && !flightsError && flights.length === 0;
  const activeFlights = isPreviewSchedule ? previewFlights : flights;

  const loadFlights = useCallback(async () => {
    setFlightsLoading(true);
    setFlightsError(null);
    try {
      const data = await fetchPublicFlights();
      setFlights(data);
    } catch (error) {
      setFlightsError(
        error instanceof Error ? error.message : 'Unable to load flight schedule right now.'
      );
    } finally {
      setFlightsLoading(false);
    }
  }, []);

  const loadUserBookings = useCallback(async () => {
    if (!user) {
      setBookings([]);
      return;
    }
    setBookingsLoading(true);
    setBookingsError(null);
    try {
      const data = await fetchUserBookings(user.uid);
      setBookings(data);
    } catch (error) {
      setBookingsError(
        error instanceof Error ? error.message : 'Unable to load your bookings right now.'
      );
    } finally {
      setBookingsLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void loadFlights();
  }, [loadFlights]);

  useEffect(() => {
    if (authReady) {
      void loadUserBookings();
    }
  }, [authReady, loadUserBookings]);

  const { displayedFlights, relaxedMatchNotice } = useMemo(() => {
    const exact = activeFlights.filter((f) => {
      if (filters.origin && f.originCode !== filters.origin) return false;
      if (filters.destination && f.destinationCode !== filters.destination) return false;
      if (filters.date && f.departureDate !== filters.date) return false;
      return true;
    });

    if (exact.length > 0 || (!filters.origin && !filters.destination && !filters.date)) {
      return { displayedFlights: exact, relaxedMatchNotice: null as string | null };
    }

    // Fallback 1: Match origin + destination on any date if date filtered out all results
    if (filters.date && (filters.origin || filters.destination)) {
      const anyDate = activeFlights.filter((f) => {
        if (filters.origin && f.originCode !== filters.origin) return false;
        if (filters.destination && f.destinationCode !== filters.destination) return false;
        return true;
      });
      if (anyDate.length > 0) {
        return {
          displayedFlights: anyDate,
          relaxedMatchNotice: `No departures on ${filters.date}. Showing available dates for your selected route.`,
        };
      }
    }

    // Fallback 2: Match selected destination from any origin when origin+destination pair has no direct flight
    if (filters.destination) {
      const byDest = activeFlights.filter((f) => f.destinationCode === filters.destination);
      if (byDest.length > 0) {
        return {
          displayedFlights: byDest,
          relaxedMatchNotice: filters.origin
            ? `No direct flight from ${filters.origin} to ${filters.destination}. Showing all available flights arriving in ${filters.destination}.`
            : `Showing available flights arriving in ${filters.destination} on nearby dates.`,
        };
      }
    }

    // Fallback 3: Match selected origin to any destination
    if (filters.origin) {
      const byOrigin = activeFlights.filter((f) => f.originCode === filters.origin);
      if (byOrigin.length > 0) {
        return {
          displayedFlights: byOrigin,
          relaxedMatchNotice: `Showing all available departures from ${filters.origin}.`,
        };
      }
    }

    return { displayedFlights: exact, relaxedMatchNotice: null as string | null };
  }, [activeFlights, filters]);

  const activeConfirmedBookings = useMemo(
    () => bookings.filter((b) => b.status === 'confirmed').length,
    [bookings]
  );

  const handleNavigate = (view: AppView) => {
    setSelectedFlight(null);
    setActiveView(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSeedFromEmpty = async () => {
    setSeeding(true);
    try {
      await seedInitialFlights();
      await loadFlights();
    } catch (error) {
      setFlightsError(
        error instanceof Error ? error.message : 'Unable to publish sample schedule.'
      );
    } finally {
      setSeeding(false);
    }
  };

  const handleSelectFlight = async (flight: Flight) => {
    if (isPreviewSchedule && isAdmin) {
      setSeeding(true);
      try {
        await seedInitialFlights();
        const refreshed = await fetchPublicFlights();
        setFlights(refreshed);
        const liveMatch = refreshed.find((f) => f.id === flight.id) || flight;
        setSelectedFlight(liveMatch);
      } catch (error) {
        setFlightsError(
          error instanceof Error ? error.message : 'Unable to publish schedule for booking.'
        );
      } finally {
        setSeeding(false);
      }
    } else {
      setSelectedFlight(flight);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleBookingConfirmed = async () => {
    await Promise.all([loadFlights(), loadUserBookings()]);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Navbar
        activeView={activeView}
        onNavigate={handleNavigate}
        bookingCount={activeConfirmedBookings}
      />

      {authError && (
        <div className="bg-amber-50 border-b border-amber-200 px-6 py-3">
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-4 text-xs text-amber-900">
            <span>{authError}</span>
            <button
              type="button"
              onClick={clearAuthError}
              className="font-semibold underline cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      <main className="flex-1">
        {selectedFlight ? (
          <SeatBookingModal
            flight={selectedFlight}
            isPreview={isPreviewSchedule}
            onClose={() => setSelectedFlight(null)}
            onBookingConfirmed={() => void handleBookingConfirmed()}
            onViewBookings={() => handleNavigate('bookings')}
          />
        ) : activeView === 'flights' ? (
          <>
            <FlightSearchHero
              flights={activeFlights}
              filters={filters}
              onChange={setFilters}
              onReset={() => setFilters(INITIAL_FILTERS)}
              totalMatching={displayedFlights.length}
            />
            <FlightList
              flights={displayedFlights}
              loading={flightsLoading}
              error={flightsError}
              cabinFilter={filters.cabin}
              isAdmin={isAdmin}
              isPreviewSchedule={isPreviewSchedule}
              relaxedMatchNotice={relaxedMatchNotice}
              onSelectFlight={(flight) => void handleSelectFlight(flight)}
              onResetFilters={() => setFilters(INITIAL_FILTERS)}
              onSeedFlights={handleSeedFromEmpty}
              seeding={seeding}
            />
          </>
        ) : activeView === 'bookings' ? (
          <MyBookingsView
            bookings={bookings}
            loading={bookingsLoading}
            error={bookingsError}
            onRefresh={async () => {
              await Promise.all([loadUserBookings(), loadFlights()]);
            }}
            onBrowseFlights={() => handleNavigate('flights')}
          />
        ) : activeView === 'cabins' ? (
          <CabinExperienceSection onBrowseFlights={() => handleNavigate('flights')} />
        ) : (
          <AdminDashboard
            onScheduleMutated={async () => {
              await Promise.all([loadFlights(), loadUserBookings()]);
            }}
          />
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white mt-16">
        <div className="max-w-7xl mx-auto px-6 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex items-center gap-3">
            <span
              className="font-bold text-slate-900 text-sm"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Meridian Air
            </span>
            <span aria-hidden="true">·</span>
            <span>Airline Reservation & Flight Operations</span>
          </div>
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => handleNavigate('flights')}
              className="hover:text-slate-900 transition-colors cursor-pointer"
            >
              Timetable
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('bookings')}
              className="hover:text-slate-900 transition-colors cursor-pointer"
            >
              My Bookings
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('cabins')}
              className="hover:text-slate-900 transition-colors cursor-pointer"
            >
              Cabins
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('admin')}
              className="hover:text-slate-900 transition-colors cursor-pointer"
            >
              Flight Operations
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <MeridianAirShell />
      </AuthProvider>
    </ErrorBoundary>
  );
}

import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import {
  generatePNR,
  getDefaultSeedFlights,
  VALIDATION,
  type Booking,
  type CabinClass,
  type Flight,
  type FlightInput,
  type SeatReservation,
} from '../types/airline';

const BOOTSTRAP_ADMIN_EMAIL = 'ak95349135@gmail.com';

export async function syncUserProfile(user: User): Promise<void> {
  if (!user.emailVerified || !user.email) return;
  const userPath = `users/${user.uid}`;
  const userRef = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(userRef);
    const safeName = (user.displayName || user.email.split('@')[0] || 'Passenger').slice(
      0,
      VALIDATION.MAX_PASSENGER_NAME
    );
    const safeEmail = user.email.slice(0, VALIDATION.MAX_EMAIL);

    if (!snap.exists()) {
      await setDoc(userRef, {
        uid: user.uid,
        displayName: safeName,
        email: safeEmail,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(userRef, {
        displayName: safeName,
        email: safeEmail,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }
}

export async function checkIsAdmin(user: User | null): Promise<boolean> {
  if (!user || !user.emailVerified) return false;
  if (user.email === BOOTSTRAP_ADMIN_EMAIL) return true;

  const adminPath = `admins/${user.uid}`;
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    return snap.exists();
  } catch (error) {
    // Non-admins reading their own missing admin doc are permitted by rules;
    // return false on any permission error.
    console.warn('Admin check returned false:', error);
    return false;
  }
}

export async function fetchPublicFlights(): Promise<Flight[]> {
  const path = 'flights';
  try {
    const q = query(collection(db, path), where('visibility', '==', 'public'), limit(60));
    const snapshot = await getDocs(q);
    return snapshot.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<Flight, 'id'>) }))
      .sort((a, b) =>
        `${a.departureDate} ${a.departureTime}`.localeCompare(`${b.departureDate} ${b.departureTime}`)
      );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllFlightsAdmin(): Promise<Flight[]> {
  const path = 'flights';
  try {
    const q = query(collection(db, path), limit(100));
    const snapshot = await getDocs(q);
    return snapshot.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<Flight, 'id'>) }))
      .sort((a, b) =>
        `${a.departureDate} ${a.departureTime}`.localeCompare(`${b.departureDate} ${b.departureTime}`)
      );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export function subscribeFlightSeats(
  flightId: string,
  onSeats: (seats: SeatReservation[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = `flights/${flightId}/seats`;
  const q = query(collection(db, 'flights', flightId, 'seats'), where('status', '==', 'reserved'), limit(100));

  return onSnapshot(
    q,
    (snapshot) => {
      const reserved = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<SeatReservation, 'id'>),
      }));
      onSeats(reserved);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export interface BookSeatParams {
  user: User;
  flight: Flight;
  seatNumber: string;
  cabinClass: CabinClass;
  passengerName: string;
  passengerEmail: string;
  passportNumber: string;
}

export async function bookFlightSeat(params: BookSeatParams): Promise<Booking> {
  const { user, flight, seatNumber, cabinClass } = params;
  const passengerName = params.passengerName.trim().slice(0, VALIDATION.MAX_PASSENGER_NAME);
  const passengerEmail = params.passengerEmail.trim().toLowerCase().slice(0, VALIDATION.MAX_EMAIL);
  const passportNumber = params.passportNumber.trim().toUpperCase().slice(0, VALIDATION.MAX_PASSPORT);

  if (passengerName.length < 2) {
    throw new Error('Passenger name must be at least 2 characters.');
  }
  if (!VALIDATION.EMAIL_PATTERN.test(passengerEmail)) {
    throw new Error('Please enter a valid confirmation email address.');
  }
  if (
    passportNumber.length < VALIDATION.MIN_PASSPORT ||
    !VALIDATION.PASSPORT_PATTERN.test(passportNumber)
  ) {
    throw new Error('Passport or ID number must be 5–20 alphanumeric characters.');
  }
  const seatPattern =
    cabinClass === 'business'
      ? VALIDATION.BUSINESS_SEAT_PATTERN
      : VALIDATION.ECONOMY_SEAT_PATTERN;
  if (!seatPattern.test(seatNumber)) {
    throw new Error(`Seat ${seatNumber} is not valid for ${cabinClass} cabin.`);
  }
  if (flight.status === 'cancelled') {
    throw new Error('Cannot book seats on a cancelled flight.');
  }
  if (flight.availableSeats <= 0) {
    throw new Error('No seats remain available on this flight.');
  }

  const bookingRef = doc(collection(db, 'bookings'));
  const bookingId = bookingRef.id;
  const seatRef = doc(db, 'flights', flight.id, 'seats', seatNumber);
  const flightRef = doc(db, 'flights', flight.id);

  // Verify seat is not already taken and get freshest availableSeats count
  let freshAvailableSeats = flight.availableSeats;
  try {
    const [seatSnap, flightSnap] = await Promise.all([getDoc(seatRef), getDoc(flightRef)]);
    if (seatSnap.exists()) {
      throw new Error(`Seat ${seatNumber} was just reserved by another passenger. Please pick another seat.`);
    }
    if (!flightSnap.exists()) {
      throw new Error('Selected flight is no longer available.');
    }
    const freshData = flightSnap.data() as Omit<Flight, 'id'>;
    if (freshData.status === 'cancelled') {
      throw new Error('This flight has been cancelled.');
    }
    if (freshData.availableSeats <= 0) {
      throw new Error('This flight is now sold out.');
    }
    freshAvailableSeats = freshData.availableSeats;
  } catch (error) {
    if (error instanceof Error && !error.message.includes('Missing or insufficient permissions')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.GET, `flights/${flight.id}/seats/${seatNumber}`);
  }

  const bookingReference = generatePNR();
  const totalPrice = cabinClass === 'business' ? flight.businessPrice : flight.economyPrice;

  const bookingPayload = {
    bookingReference,
    userId: user.uid,
    flightId: flight.id,
    flightNumber: flight.flightNumber,
    originCode: flight.originCode,
    destinationCode: flight.destinationCode,
    departureDate: flight.departureDate,
    departureTime: flight.departureTime,
    passengerName,
    passengerEmail,
    passportNumber,
    seatNumber,
    cabinClass,
    totalPrice,
    status: 'confirmed' as const,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const seatPayload = {
    flightId: flight.id,
    seatNumber,
    cabinClass,
    bookingId,
    status: 'reserved' as const,
    reservedAt: serverTimestamp(),
  };

  try {
    const batch = writeBatch(db);
    batch.set(bookingRef, bookingPayload);
    batch.set(seatRef, seatPayload);
    batch.update(flightRef, {
      availableSeats: freshAvailableSeats - 1,
      lastBookingId: bookingId,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();

    return {
      id: bookingId,
      bookingReference,
      userId: user.uid,
      flightId: flight.id,
      flightNumber: flight.flightNumber,
      originCode: flight.originCode,
      destinationCode: flight.destinationCode,
      departureDate: flight.departureDate,
      departureTime: flight.departureTime,
      passengerName,
      passengerEmail,
      passportNumber,
      seatNumber,
      cabinClass,
      totalPrice,
      status: 'confirmed',
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `bookings/${bookingId}`);
  }
}

export async function cancelBooking(booking: Booking): Promise<void> {
  if (booking.status === 'cancelled') return;

  const bookingRef = doc(db, 'bookings', booking.id);
  const seatRef = doc(db, 'flights', booking.flightId, 'seats', booking.seatNumber);
  const flightRef = doc(db, 'flights', booking.flightId);

  try {
    const [flightSnap, seatSnap] = await Promise.all([getDoc(flightRef), getDoc(seatRef)]);
    const batch = writeBatch(db);
    batch.update(bookingRef, {
      status: 'cancelled',
      updatedAt: serverTimestamp(),
    });
    if (seatSnap.exists()) {
      batch.delete(seatRef);
    }

    if (flightSnap.exists()) {
      const fData = flightSnap.data() as Omit<Flight, 'id'>;
      const nextSeats = Math.min(fData.totalSeats, fData.availableSeats + 1);
      if (nextSeats > fData.availableSeats) {
        batch.update(flightRef, {
          availableSeats: nextSeats,
          lastBookingId: booking.id,
          updatedAt: serverTimestamp(),
        });
      }
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `bookings/${booking.id}`);
  }
}

export async function fetchUserBookings(uid: string): Promise<Booking[]> {
  const path = 'bookings';
  try {
    const q = query(collection(db, path), where('userId', '==', uid), limit(50));
    const snapshot = await getDocs(q);
    return snapshot.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<Booking, 'id'>) }))
      .sort((a, b) => {
        const ta = a.createdAt?.toMillis?.() ?? 0;
        const tb = b.createdAt?.toMillis?.() ?? 0;
        return tb - ta;
      });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchAllBookingsAdmin(): Promise<Booking[]> {
  const path = 'bookings';
  try {
    const q = query(collection(db, path), limit(100));
    const snapshot = await getDocs(q);
    return snapshot.docs
      .map((d) => ({ id: d.id, ...(d.data() as Omit<Booking, 'id'>) }))
      .sort((a, b) => {
        const ta = a.createdAt?.toMillis?.() ?? 0;
        const tb = b.createdAt?.toMillis?.() ?? 0;
        return tb - ta;
      });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

function validateFlightInput(input: FlightInput): FlightInput {
  const normalized: FlightInput = {
    flightNumber: input.flightNumber.trim().toUpperCase(),
    originCode: input.originCode.trim().toUpperCase(),
    originCity: input.originCity.trim().slice(0, 60),
    destinationCode: input.destinationCode.trim().toUpperCase(),
    destinationCity: input.destinationCity.trim().slice(0, 60),
    departureDate: input.departureDate.trim(),
    departureTime: input.departureTime.trim(),
    arrivalTime: input.arrivalTime.trim(),
    durationMinutes: Math.round(Number(input.durationMinutes)),
    aircraft: input.aircraft.trim().slice(0, 60),
    gate: input.gate.trim().toUpperCase().slice(0, 10),
    economyPrice: Math.round(Number(input.economyPrice)),
    businessPrice: Math.round(Number(input.businessPrice)),
    totalSeats: Math.round(Number(input.totalSeats)),
    availableSeats: Math.round(Number(input.availableSeats)),
    status: input.status,
    visibility: input.visibility,
  };

  if (!VALIDATION.FLIGHT_NUMBER_PATTERN.test(normalized.flightNumber)) {
    throw new Error('Flight number must match two uppercase letters followed by 2–5 digits (e.g. MA402).');
  }
  if (!VALIDATION.IATA_PATTERN.test(normalized.originCode) || !VALIDATION.IATA_PATTERN.test(normalized.destinationCode)) {
    throw new Error('Airport codes must be 3 uppercase IATA letters (e.g. JFK, LHR).');
  }
  if (normalized.originCode === normalized.destinationCode) {
    throw new Error('Origin and destination airports cannot be identical.');
  }
  if (!VALIDATION.DATE_PATTERN.test(normalized.departureDate)) {
    throw new Error('Departure date must be YYYY-MM-DD.');
  }
  if (!VALIDATION.TIME_PATTERN.test(normalized.departureTime) || !VALIDATION.TIME_PATTERN.test(normalized.arrivalTime)) {
    throw new Error('Times must use HH:MM 24-hour format.');
  }
  if (normalized.durationMinutes < 30 || normalized.durationMinutes > 1440) {
    throw new Error('Duration must be between 30 and 1440 minutes.');
  }
  if (!VALIDATION.GATE_PATTERN.test(normalized.gate)) {
    throw new Error('Gate must contain only uppercase letters, numbers, or hyphens.');
  }
  if (normalized.economyPrice < 50 || normalized.economyPrice > 10000) {
    throw new Error('Economy fare must be between $50 and $10,000.');
  }
  if (normalized.businessPrice < 100 || normalized.businessPrice > 25000) {
    throw new Error('Business fare must be between $100 and $25,000.');
  }
  if (normalized.totalSeats < 1 || normalized.totalSeats > 400) {
    throw new Error('Total seats must be between 1 and 400.');
  }
  if (normalized.availableSeats < 0 || normalized.availableSeats > normalized.totalSeats) {
    throw new Error('Available seats must be between 0 and total seats.');
  }

  return normalized;
}

export async function createFlight(input: FlightInput): Promise<Flight> {
  const valid = validateFlightInput(input);
  const flightRef = doc(collection(db, 'flights'));
  try {
    await setDoc(flightRef, {
      ...valid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return { id: flightRef.id, ...valid };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `flights/${flightRef.id}`);
  }
}

export async function updateFlight(flightId: string, input: FlightInput): Promise<void> {
  const valid = validateFlightInput(input);
  const flightRef = doc(db, 'flights', flightId);
  try {
    await updateDoc(flightRef, {
      ...valid,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `flights/${flightId}`);
  }
}

export async function deleteFlight(flightId: string): Promise<void> {
  const flightRef = doc(db, 'flights', flightId);
  try {
    await deleteDoc(flightRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `flights/${flightId}`);
  }
}

export async function seedInitialFlights(): Promise<number> {
  const seeds = getDefaultSeedFlights();
  try {
    const existing = await fetchAllFlightsAdmin();
    const existingIds = new Set(existing.map((f) => f.id));

    const batch = writeBatch(db);
    let createdCount = 0;
    for (const flight of seeds) {
      const docId = `seed_${flight.flightNumber.toLowerCase()}_${flight.departureDate.replace(/-/g, '')}`;
      if (existingIds.has(docId)) continue;
      const ref = doc(db, 'flights', docId);
      batch.set(ref, {
        ...flight,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      createdCount += 1;
    }
    if (createdCount > 0) {
      await batch.commit();
    }
    return createdCount;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'flights');
  }
}

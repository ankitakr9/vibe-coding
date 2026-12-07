import type { Timestamp } from 'firebase/firestore';

export type FlightStatus = 'scheduled' | 'boarding' | 'delayed' | 'cancelled';
export type FlightVisibility = 'public' | 'draft';
export type CabinClass = 'business' | 'economy';
export type BookingStatus = 'confirmed' | 'cancelled';

export interface Airport {
  code: string;
  city: string;
  country: string;
  airportName: string;
}

export interface Flight {
  id: string;
  flightNumber: string;
  originCode: string;
  originCity: string;
  destinationCode: string;
  destinationCity: string;
  departureDate: string; // YYYY-MM-DD
  departureTime: string; // HH:MM
  arrivalTime: string; // HH:MM
  durationMinutes: number;
  aircraft: string;
  gate: string;
  economyPrice: number;
  businessPrice: number;
  totalSeats: number;
  availableSeats: number;
  status: FlightStatus;
  visibility: FlightVisibility;
  lastBookingId?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface SeatReservation {
  id: string;
  flightId: string;
  seatNumber: string;
  cabinClass: CabinClass;
  bookingId: string;
  status: 'reserved';
  reservedAt?: Timestamp;
}

export interface Booking {
  id: string;
  bookingReference: string;
  userId: string;
  flightId: string;
  flightNumber: string;
  originCode: string;
  destinationCode: string;
  departureDate: string;
  departureTime: string;
  passengerName: string;
  passengerEmail: string;
  passportNumber: string;
  seatNumber: string;
  cabinClass: CabinClass;
  totalPrice: number;
  status: BookingStatus;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface FlightInput {
  flightNumber: string;
  originCode: string;
  originCity: string;
  destinationCode: string;
  destinationCity: string;
  departureDate: string;
  departureTime: string;
  arrivalTime: string;
  durationMinutes: number;
  aircraft: string;
  gate: string;
  economyPrice: number;
  businessPrice: number;
  totalSeats: number;
  availableSeats: number;
  status: FlightStatus;
  visibility: FlightVisibility;
}

// Validation constants synchronized verbatim with firebase-blueprint.json & firestore.rules
export const VALIDATION = {
  FLIGHT_NUMBER_PATTERN: /^[A-Z]{2}[0-9]{2,5}$/,
  IATA_PATTERN: /^[A-Z]{3}$/,
  DATE_PATTERN: /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/,
  TIME_PATTERN: /^[0-2][0-9]:[0-5][0-9]$/,
  GATE_PATTERN: /^[A-Z0-9-]+$/,
  PASSPORT_PATTERN: /^[A-Z0-9-]+$/,
  EMAIL_PATTERN: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  BUSINESS_SEAT_PATTERN: /^[12][ABEF]$/,
  ECONOMY_SEAT_PATTERN: /^([3-9]|10)[A-F]$/,
  PNR_PATTERN: /^[A-Z0-9]{6}$/,
  MAX_PASSENGER_NAME: 100,
  MAX_EMAIL: 254,
  MAX_PASSPORT: 20,
  MIN_PASSPORT: 5,
  CABIN_TOTAL_SEATS: 56,
} as const;

export const AIRPORTS: Airport[] = [
  { code: 'JFK', city: 'New York', country: 'United States', airportName: 'John F. Kennedy Intl' },
  { code: 'LAX', city: 'Los Angeles', country: 'United States', airportName: 'Los Angeles Intl' },
  { code: 'LHR', city: 'London', country: 'United Kingdom', airportName: 'London Heathrow' },
  { code: 'SFO', city: 'San Francisco', country: 'United States', airportName: 'San Francisco Intl' },
  { code: 'ORD', city: 'Chicago', country: 'United States', airportName: "O'Hare Intl" },
  { code: 'CDG', city: 'Paris', country: 'France', airportName: 'Charles de Gaulle' },
  { code: 'HND', city: 'Tokyo', country: 'Japan', airportName: 'Tokyo Haneda' },
  { code: 'DXB', city: 'Dubai', country: 'United Arab Emirates', airportName: 'Dubai Intl' },
  { code: 'ZRH', city: 'Zurich', country: 'Switzerland', airportName: 'Zurich Airport' },
  { code: 'SIN', city: 'Singapore', country: 'Singapore', airportName: 'Singapore Changi' },
];

export const BUSINESS_ROWS = [1, 2] as const;
export const BUSINESS_COLS_LEFT = ['A', 'B'] as const;
export const BUSINESS_COLS_RIGHT = ['E', 'F'] as const;

export const ECONOMY_ROWS = [3, 4, 5, 6, 7, 8, 9, 10] as const;
export const ECONOMY_COLS_LEFT = ['A', 'B', 'C'] as const;
export const ECONOMY_COLS_RIGHT = ['D', 'E', 'F'] as const;

export function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${h}h ${String(m).padStart(2, '0')}m`;
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function getOffsetDateISO(daysFromNow: number): string {
  const date = new Date();
  date.setDate(date.getDate() + daysFromNow);
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function generatePNR(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let result = '';
  for (let i = 0; i < 6; i++) {
    result += chars[Math.floor(Math.random() * chars.length)];
  }
  return result;
}

export function getDefaultSeedFlights(): FlightInput[] {
  const d0 = getOffsetDateISO(0);
  const d1 = getOffsetDateISO(1);
  const d2 = getOffsetDateISO(2);

  return [
    {
      flightNumber: 'MA104',
      originCode: 'JFK',
      originCity: 'New York',
      destinationCode: 'LHR',
      destinationCity: 'London',
      departureDate: d0,
      departureTime: '18:40',
      arrivalTime: '06:55',
      durationMinutes: 435,
      aircraft: 'Airbus A350-900',
      gate: 'B14',
      economyPrice: 540,
      businessPrice: 1890,
      totalSeats: 56,
      availableSeats: 56,
      status: 'scheduled',
      visibility: 'public',
    },
    {
      flightNumber: 'MA218',
      originCode: 'JFK',
      originCity: 'New York',
      destinationCode: 'LAX',
      destinationCity: 'Los Angeles',
      departureDate: d0,
      departureTime: '08:15',
      arrivalTime: '11:45',
      durationMinutes: 390,
      aircraft: 'Boeing 787-9 Dreamliner',
      gate: 'A07',
      economyPrice: 310,
      businessPrice: 980,
      totalSeats: 56,
      availableSeats: 56,
      status: 'boarding',
      visibility: 'public',
    },
    {
      flightNumber: 'MA302',
      originCode: 'SFO',
      originCity: 'San Francisco',
      destinationCode: 'HND',
      destinationCity: 'Tokyo',
      departureDate: d0,
      departureTime: '11:30',
      arrivalTime: '15:50',
      durationMinutes: 680,
      aircraft: 'Airbus A350-1000',
      gate: 'G04',
      economyPrice: 820,
      businessPrice: 2940,
      totalSeats: 56,
      availableSeats: 56,
      status: 'scheduled',
      visibility: 'public',
    },
    {
      flightNumber: 'MA415',
      originCode: 'LHR',
      originCity: 'London',
      destinationCode: 'ZRH',
      destinationCity: 'Zurich',
      departureDate: d1,
      departureTime: '09:20',
      arrivalTime: '12:05',
      durationMinutes: 105,
      aircraft: 'Airbus A220-300',
      gate: 'C22',
      economyPrice: 185,
      businessPrice: 520,
      totalSeats: 56,
      availableSeats: 56,
      status: 'scheduled',
      visibility: 'public',
    },
    {
      flightNumber: 'MA509',
      originCode: 'ORD',
      originCity: 'Chicago',
      destinationCode: 'CDG',
      destinationCity: 'Paris',
      departureDate: d1,
      departureTime: '17:10',
      arrivalTime: '08:25',
      durationMinutes: 515,
      aircraft: 'Boeing 787-9 Dreamliner',
      gate: 'M11',
      economyPrice: 615,
      businessPrice: 2150,
      totalSeats: 56,
      availableSeats: 56,
      status: 'scheduled',
      visibility: 'public',
    },
    {
      flightNumber: 'MA612',
      originCode: 'LAX',
      originCity: 'Los Angeles',
      destinationCode: 'JFK',
      destinationCity: 'New York',
      departureDate: d1,
      departureTime: '13:05',
      arrivalTime: '21:30',
      durationMinutes: 325,
      aircraft: 'Airbus A321neo',
      gate: 'T4-42',
      economyPrice: 295,
      businessPrice: 940,
      totalSeats: 56,
      availableSeats: 56,
      status: 'delayed',
      visibility: 'public',
    },
    {
      flightNumber: 'MA740',
      originCode: 'DXB',
      originCity: 'Dubai',
      destinationCode: 'SIN',
      destinationCity: 'Singapore',
      departureDate: d1,
      departureTime: '02:45',
      arrivalTime: '14:15',
      durationMinutes: 450,
      aircraft: 'Airbus A350-900',
      gate: 'D09',
      economyPrice: 490,
      businessPrice: 1760,
      totalSeats: 56,
      availableSeats: 56,
      status: 'scheduled',
      visibility: 'public',
    },
    {
      flightNumber: 'MA825',
      originCode: 'CDG',
      originCity: 'Paris',
      destinationCode: 'ORD',
      destinationCity: 'Chicago',
      departureDate: d2,
      departureTime: '10:50',
      arrivalTime: '13:35',
      durationMinutes: 525,
      aircraft: 'Airbus A350-900',
      gate: 'E03',
      economyPrice: 590,
      businessPrice: 2050,
      totalSeats: 56,
      availableSeats: 56,
      status: 'scheduled',
      visibility: 'public',
    },
    {
      flightNumber: 'MA910',
      originCode: 'HND',
      originCity: 'Tokyo',
      destinationCode: 'SFO',
      destinationCity: 'San Francisco',
      departureDate: d2,
      departureTime: '16:15',
      arrivalTime: '09:40',
      durationMinutes: 565,
      aircraft: 'Boeing 787-9 Dreamliner',
      gate: '112',
      economyPrice: 790,
      businessPrice: 2820,
      totalSeats: 56,
      availableSeats: 56,
      status: 'scheduled',
      visibility: 'public',
    },
    {
      flightNumber: 'MA955',
      originCode: 'ZRH',
      originCity: 'Zurich',
      destinationCode: 'DXB',
      destinationCity: 'Dubai',
      departureDate: d2,
      departureTime: '14:25',
      arrivalTime: '23:10',
      durationMinutes: 375,
      aircraft: 'Airbus A350-900',
      gate: 'E18',
      economyPrice: 530,
      businessPrice: 1920,
      totalSeats: 56,
      availableSeats: 56,
      status: 'scheduled',
      visibility: 'public',
    },
  ];
}

export function getPreviewFlights(): Flight[] {
  return getDefaultSeedFlights().map((flight) => ({
    ...flight,
    id: `seed_${flight.flightNumber.toLowerCase()}_${flight.departureDate.replace(/-/g, '')}`,
  }));
}

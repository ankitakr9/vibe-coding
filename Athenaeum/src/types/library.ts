import { Timestamp } from 'firebase/firestore';

export const BOOTSTRAPPED_ADMIN_EMAIL = 'ak95349135@gmail.com';
export const DEFAULT_FINE_RATE_PER_DAY = 1.5;

export const BOOK_CATEGORIES = [
  'Computer Science',
  'Software Engineering',
  'Architecture & Design',
  'Literature & History',
  'Natural Sciences',
  'Mathematics',
  'Philosophy',
  'Economics',
] as const;

export type BookCategory = (typeof BOOK_CATEGORIES)[number];

export const COVER_KEYS = [
  'algorithms',
  'architecture',
  'literature',
  'science',
  'typographic',
] as const;

export type CoverKey = (typeof COVER_KEYS)[number];

export const COVER_IMAGES: Record<Exclude<CoverKey, 'typographic'>, string> = {
  algorithms: '/src/assets/images/book_cover_algorithms_1796186688037.jpg',
  architecture: '/src/assets/images/book_cover_architecture_1796186689890.jpg',
  literature: '/src/assets/images/book_cover_literature_1796186689486.jpg',
  science: '/src/assets/images/book_cover_science_1796186689233.jpg',
};

export const LIBRARY_BANNER_IMAGE =
  '/src/assets/images/library_reading_hall_1796186688493.jpg';

// Verbatim constraints synced with firebase-blueprint.json & firestore.rules
export const FIELD_LIMITS = {
  titleMax: 180,
  authorMax: 120,
  isbnMin: 10,
  isbnMax: 20,
  shelfMin: 2,
  shelfMax: 32,
  summaryMax: 600,
  displayNameMax: 100,
  minYear: 1450,
  maxYear: 2100,
  minCopies: 1,
  maxCopies: 200,
} as const;

export const FIELD_PATTERNS = {
  isbn: /^[0-9Xx-]+$/,
  shelfLocation: /^[A-Z0-9\-. ]+$/,
  docId: /^[a-zA-Z0-9_-]+$/,
} as const;

export interface Book {
  id: string;
  title: string;
  author: string;
  isbn: string;
  category: BookCategory;
  publishedYear: number;
  shelfLocation: string;
  totalCopies: number;
  availableCopies: number;
  summary: string;
  coverKey: CoverKey;
  isCatalogVisible: boolean;
  lastLoanId: string;
  createdBy: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface BookFormInput {
  title: string;
  author: string;
  isbn: string;
  category: BookCategory;
  publishedYear: number;
  shelfLocation: string;
  totalCopies: number;
  summary: string;
  coverKey: CoverKey;
}

export interface Loan {
  id: string;
  bookId: string;
  bookTitle: string;
  bookAuthor: string;
  bookIsbn: string;
  userId: string;
  borrowerName: string;
  status: 'issued' | 'returned';
  issuedAt: Timestamp | null;
  dueDate: Timestamp | null;
  returnedAt: Timestamp | null;
  fineRatePerDay: number;
  fineAmount: number;
  finePaid: boolean;
  updatedAt: Timestamp | null;
}

export interface MemberProfile {
  id: string;
  uid: string;
  displayName: string;
  photoURL: string;
  role: 'member' | 'admin';
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export type ActiveView =
  | 'catalog'
  | 'my-loans'
  | 'circulation'
  | 'manage-books'
  | 'members';

export function getDaysOverdue(
  dueDate: Timestamp | null,
  referenceDate: Date = new Date()
): number {
  if (!dueDate) return 0;
  const dueMs = dueDate.toDate().getTime();
  const refMs = referenceDate.getTime();
  if (refMs <= dueMs) return 0;
  return Math.ceil((refMs - dueMs) / (1000 * 60 * 60 * 24));
}

export function getDaysRemaining(
  dueDate: Timestamp | null,
  referenceDate: Date = new Date()
): number {
  if (!dueDate) return 0;
  const dueMs = dueDate.toDate().getTime();
  const refMs = referenceDate.getTime();
  return Math.ceil((dueMs - refMs) / (1000 * 60 * 60 * 24));
}

export function calculateAccruedFine(
  loan: Pick<Loan, 'status' | 'dueDate' | 'fineRatePerDay' | 'fineAmount'>,
  referenceDate: Date = new Date()
): number {
  if (loan.status === 'returned') {
    return Number(loan.fineAmount || 0);
  }
  const overdueDays = getDaysOverdue(loan.dueDate, referenceDate);
  if (overdueDays <= 0) return 0;
  const computed = overdueDays * (loan.fineRatePerDay || DEFAULT_FINE_RATE_PER_DAY);
  return Math.min(1000, Math.round(computed * 100) / 100);
}

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
  }).format(amount);
}

export function formatShortDate(ts: Timestamp | null | undefined): string {
  if (!ts) return '—';
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
  }).format(ts.toDate());
}

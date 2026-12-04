import { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  Unsubscribe,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  BOOK_CATEGORIES,
  Book,
  BookFormInput,
  BOOTSTRAPPED_ADMIN_EMAIL,
  calculateAccruedFine,
  COVER_KEYS,
  DEFAULT_FINE_RATE_PER_DAY,
  FIELD_LIMITS,
  FIELD_PATTERNS,
  Loan,
  MemberProfile,
} from '../types/library';
import { db, handleFirestoreError, OperationType } from './firebase';

function generateDocId(prefix: string): string {
  const randomPart = Math.random().toString(36).slice(2, 10);
  return `${prefix}-${Date.now()}-${randomPart}`;
}

export function validateBookInput(input: BookFormInput): string | null {
  const title = input.title.trim();
  const author = input.author.trim();
  const isbn = input.isbn.trim();
  const shelf = input.shelfLocation.trim().toUpperCase();
  const summary = input.summary.trim();

  if (!title || title.length > FIELD_LIMITS.titleMax) {
    return `Title is required (max ${FIELD_LIMITS.titleMax} characters).`;
  }
  if (!author || author.length > FIELD_LIMITS.authorMax) {
    return `Author is required (max ${FIELD_LIMITS.authorMax} characters).`;
  }
  if (
    isbn.length < FIELD_LIMITS.isbnMin ||
    isbn.length > FIELD_LIMITS.isbnMax ||
    !FIELD_PATTERNS.isbn.test(isbn)
  ) {
    return 'ISBN must be 10–20 characters using digits, X, or hyphens.';
  }
  if (!BOOK_CATEGORIES.includes(input.category)) {
    return 'Please select a valid catalog category.';
  }
  if (
    !Number.isInteger(input.publishedYear) ||
    input.publishedYear < FIELD_LIMITS.minYear ||
    input.publishedYear > FIELD_LIMITS.maxYear
  ) {
    return `Published year must be an integer between ${FIELD_LIMITS.minYear} and ${FIELD_LIMITS.maxYear}.`;
  }
  if (
    shelf.length < FIELD_LIMITS.shelfMin ||
    shelf.length > FIELD_LIMITS.shelfMax ||
    !FIELD_PATTERNS.shelfLocation.test(shelf)
  ) {
    return 'Shelf location must be 2–32 uppercase letters, digits, hyphens, dots, or spaces (e.g., QA-76.73).';
  }
  if (
    !Number.isInteger(input.totalCopies) ||
    input.totalCopies < FIELD_LIMITS.minCopies ||
    input.totalCopies > FIELD_LIMITS.maxCopies
  ) {
    return `Total copies must be between ${FIELD_LIMITS.minCopies} and ${FIELD_LIMITS.maxCopies}.`;
  }
  if (summary.length > FIELD_LIMITS.summaryMax) {
    return `Summary cannot exceed ${FIELD_LIMITS.summaryMax} characters.`;
  }
  if (!COVER_KEYS.includes(input.coverKey)) {
    return 'Please select a valid cover style.';
  }
  return null;
}

export async function syncUserProfile(user: User): Promise<{
  isAdmin: boolean;
  isBootstrappedAdmin: boolean;
}> {
  const isBootstrapped =
    Boolean(user.emailVerified) && user.email === BOOTSTRAPPED_ADMIN_EMAIL;
  const userPath = `users/${user.uid}`;
  const privatePath = `users/${user.uid}/private/info`;

  const displayName = (user.displayName || user.email?.split('@')[0] || 'Library Member')
    .trim()
    .slice(0, FIELD_LIMITS.displayNameMax);
  const photoURL = (user.photoURL || '').trim().slice(0, 500);
  const email = (user.email || 'member@athenaeum.local').trim().slice(0, 254);

  try {
    const userRef = doc(db, 'users', user.uid);
    const snap = await getDoc(userRef);

    if (!snap.exists()) {
      await setDoc(userRef, {
        uid: user.uid,
        displayName,
        photoURL,
        role: isBootstrapped ? 'admin' : 'member',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const existingData = snap.data();
      if (existingData.displayName !== displayName || existingData.photoURL !== photoURL) {
        await updateDoc(userRef, {
          displayName,
          photoURL,
          updatedAt: serverTimestamp(),
        });
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, userPath);
  }

  try {
    const privateRef = doc(db, 'users', user.uid, 'private', 'info');
    const privSnap = await getDoc(privateRef);
    if (!privSnap.exists()) {
      await setDoc(privateRef, {
        uid: user.uid,
        email,
        updatedAt: serverTimestamp(),
      });
    } else if (privSnap.data().email !== email) {
      await updateDoc(privateRef, {
        email,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, privatePath);
  }

  let hasAdminRecord = false;
  if (!isBootstrapped) {
    try {
      const adminSnap = await getDoc(doc(db, 'admins', user.uid));
      hasAdminRecord = adminSnap.exists();
    } catch {
      hasAdminRecord = false;
    }
  }

  return {
    isAdmin: isBootstrapped || hasAdminRecord,
    isBootstrappedAdmin: isBootstrapped,
  };
}

export function subscribeCatalog(
  onData: (books: Book[]) => void,
  onError: (error: Error) => void
): Unsubscribe {
  const q = query(collection(db, 'books'), where('isCatalogVisible', '==', true));
  return onSnapshot(
    q,
    (snapshot) => {
      const items: Book[] = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<Book, 'id'>),
      }));
      items.sort((a, b) => a.title.localeCompare(b.title));
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'books');
      } catch (err) {
        onError(err instanceof Error ? err : new Error(String(err)));
      }
    }
  );
}

export function subscribeUserLoans(
  userId: string,
  onData: (loans: Loan[]) => void,
  onError: (error: Error) => void
): Unsubscribe {
  const q = query(collection(db, 'loans'), where('userId', '==', userId));
  return onSnapshot(
    q,
    (snapshot) => {
      const items: Loan[] = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<Loan, 'id'>),
      }));
      items.sort((a, b) => {
        const aTime = a.issuedAt?.toMillis() ?? Date.now();
        const bTime = b.issuedAt?.toMillis() ?? Date.now();
        return bTime - aTime;
      });
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'loans');
      } catch (err) {
        onError(err instanceof Error ? err : new Error(String(err)));
      }
    }
  );
}

export function subscribeAllLoans(
  onData: (loans: Loan[]) => void,
  onError: (error: Error) => void
): Unsubscribe {
  const q = query(collection(db, 'loans'));
  return onSnapshot(
    q,
    (snapshot) => {
      const items: Loan[] = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<Loan, 'id'>),
      }));
      items.sort((a, b) => {
        const aTime = a.issuedAt?.toMillis() ?? Date.now();
        const bTime = b.issuedAt?.toMillis() ?? Date.now();
        return bTime - aTime;
      });
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'loans');
      } catch (err) {
        onError(err instanceof Error ? err : new Error(String(err)));
      }
    }
  );
}

export function subscribeAllMembers(
  onData: (members: MemberProfile[]) => void,
  onError: (error: Error) => void
): Unsubscribe {
  const q = query(collection(db, 'users'));
  return onSnapshot(
    q,
    (snapshot) => {
      const items: MemberProfile[] = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<MemberProfile, 'id'>),
      }));
      items.sort((a, b) => a.displayName.localeCompare(b.displayName));
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'users');
      } catch (err) {
        onError(err instanceof Error ? err : new Error(String(err)));
      }
    }
  );
}

export async function addBook(input: BookFormInput, adminUid: string): Promise<string> {
  const validationError = validateBookInput(input);
  if (validationError) {
    throw new Error(validationError);
  }

  const bookId = generateDocId('book');
  const path = `books/${bookId}`;

  try {
    await setDoc(doc(db, 'books', bookId), {
      title: input.title.trim().slice(0, FIELD_LIMITS.titleMax),
      author: input.author.trim().slice(0, FIELD_LIMITS.authorMax),
      isbn: input.isbn.trim().slice(0, FIELD_LIMITS.isbnMax),
      category: input.category,
      publishedYear: Math.trunc(input.publishedYear),
      shelfLocation: input.shelfLocation.trim().toUpperCase().slice(0, FIELD_LIMITS.shelfMax),
      totalCopies: Math.trunc(input.totalCopies),
      availableCopies: Math.trunc(input.totalCopies),
      summary: input.summary.trim().slice(0, FIELD_LIMITS.summaryMax),
      coverKey: input.coverKey,
      isCatalogVisible: true,
      lastLoanId: '',
      createdBy: adminUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return bookId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateBook(
  existingBook: Book,
  input: BookFormInput
): Promise<void> {
  const validationError = validateBookInput(input);
  if (validationError) {
    throw new Error(validationError);
  }

  const checkedOutCount = existingBook.totalCopies - existingBook.availableCopies;
  const nextTotal = Math.trunc(input.totalCopies);
  if (nextTotal < checkedOutCount) {
    throw new Error(
      `Cannot reduce total copies below ${checkedOutCount} currently issued copies.`
    );
  }
  const nextAvailable = nextTotal - checkedOutCount;
  const path = `books/${existingBook.id}`;

  try {
    await updateDoc(doc(db, 'books', existingBook.id), {
      title: input.title.trim().slice(0, FIELD_LIMITS.titleMax),
      author: input.author.trim().slice(0, FIELD_LIMITS.authorMax),
      isbn: input.isbn.trim().slice(0, FIELD_LIMITS.isbnMax),
      category: input.category,
      publishedYear: Math.trunc(input.publishedYear),
      shelfLocation: input.shelfLocation.trim().toUpperCase().slice(0, FIELD_LIMITS.shelfMax),
      totalCopies: nextTotal,
      availableCopies: nextAvailable,
      summary: input.summary.trim().slice(0, FIELD_LIMITS.summaryMax),
      coverKey: input.coverKey,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteBook(book: Book): Promise<void> {
  if (book.availableCopies < book.totalCopies) {
    throw new Error(
      'Return all issued copies before removing this book from the catalog.'
    );
  }
  const path = `books/${book.id}`;
  try {
    await deleteDoc(doc(db, 'books', book.id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function issueBook(
  book: Book,
  user: User,
  loanDurationDays: number
): Promise<string> {
  if (book.availableCopies <= 0) {
    throw new Error('No copies are currently available on the shelf.');
  }
  const safeDays = Math.min(30, Math.max(1, Math.trunc(loanDurationDays)));
  const loanId = generateDocId('loan');
  const dueDate = Timestamp.fromDate(
    new Date(Date.now() + safeDays * 24 * 60 * 60 * 1000)
  );
  const borrowerName = (user.displayName || user.email?.split('@')[0] || 'Library Member')
    .trim()
    .slice(0, FIELD_LIMITS.displayNameMax);

  const batch = writeBatch(db);
  const loanRef = doc(db, 'loans', loanId);
  const bookRef = doc(db, 'books', book.id);

  batch.set(loanRef, {
    bookId: book.id,
    bookTitle: book.title.slice(0, FIELD_LIMITS.titleMax),
    bookAuthor: book.author.slice(0, FIELD_LIMITS.authorMax),
    bookIsbn: book.isbn.slice(0, FIELD_LIMITS.isbnMax),
    userId: user.uid,
    borrowerName,
    status: 'issued',
    issuedAt: serverTimestamp(),
    dueDate,
    returnedAt: null,
    fineRatePerDay: DEFAULT_FINE_RATE_PER_DAY,
    fineAmount: 0,
    finePaid: false,
    updatedAt: serverTimestamp(),
  });

  batch.update(bookRef, {
    availableCopies: book.availableCopies - 1,
    lastLoanId: loanId,
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
    return loanId;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `loans/${loanId}`);
  }
}

export async function returnLoan(
  loan: Loan,
  book: Book | undefined,
  markFinePaidOnReturn = false
): Promise<void> {
  if (loan.status !== 'issued') {
    throw new Error('This loan has already been returned.');
  }

  let targetBook = book;
  if (!targetBook) {
    try {
      const snap = await getDoc(doc(db, 'books', loan.bookId));
      if (!snap.exists()) {
        throw new Error('Referenced catalog book no longer exists.');
      }
      targetBook = { id: snap.id, ...(snap.data() as Omit<Book, 'id'>) };
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `books/${loan.bookId}`);
    }
  }

  const accruedFine = calculateAccruedFine(loan, new Date());
  const batch = writeBatch(db);
  const loanRef = doc(db, 'loans', loan.id);
  const bookRef = doc(db, 'books', targetBook.id);

  const loanPatch: Record<string, unknown> = {
    status: 'returned',
    returnedAt: serverTimestamp(),
    fineAmount: accruedFine,
    updatedAt: serverTimestamp(),
  };

  if (markFinePaidOnReturn) {
    loanPatch.finePaid = true;
  }

  batch.update(loanRef, loanPatch);
  batch.update(bookRef, {
    availableCopies: Math.min(targetBook.totalCopies, targetBook.availableCopies + 1),
    lastLoanId: loan.id,
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `loans/${loan.id}`);
  }
}

export async function settleLoanFine(loan: Loan): Promise<void> {
  const path = `loans/${loan.id}`;
  const fineAmount = calculateAccruedFine(loan, new Date());
  try {
    await updateDoc(doc(db, 'loans', loan.id), {
      fineAmount,
      finePaid: true,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adjustLoanDueDate(
  loanId: string,
  newDueDate: Date
): Promise<void> {
  const path = `loans/${loanId}`;
  try {
    await updateDoc(doc(db, 'loans', loanId), {
      dueDate: Timestamp.fromDate(newDueDate),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function toggleMemberAdminRole(
  member: MemberProfile,
  makeAdmin: boolean,
  currentAdminUid: string
): Promise<void> {
  if (member.uid === currentAdminUid) {
    throw new Error('You cannot change your own Librarian role.');
  }

  const batch = writeBatch(db);
  const userRef = doc(db, 'users', member.uid);
  const adminRef = doc(db, 'admins', member.uid);

  batch.update(userRef, {
    role: makeAdmin ? 'admin' : 'member',
    updatedAt: serverTimestamp(),
  });

  if (makeAdmin) {
    batch.set(adminRef, {
      uid: member.uid,
      grantedBy: currentAdminUid,
      createdAt: serverTimestamp(),
    });
  } else {
    batch.delete(adminRef);
  }

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `admins/${member.uid}`);
  }
}

const STARTER_CATALOG: BookFormInput[] = [
  {
    title: 'Spring Boot in Action',
    author: 'Craig Walls',
    isbn: '978-1617292545',
    category: 'Software Engineering',
    publishedYear: 2016,
    shelfLocation: 'QA-76.73-W35',
    totalCopies: 4,
    summary:
      'A practical guide to building production Java web applications with Spring Boot auto-configuration, Spring Security, and Thymeleaf templates.',
    coverKey: 'algorithms',
  },
  {
    title: 'High-Performance Java Persistence',
    author: 'Vlad Mihalcea',
    isbn: '978-9730228236',
    category: 'Computer Science',
    publishedYear: 2016,
    shelfLocation: 'QA-76.9-M54',
    totalCopies: 3,
    summary:
      'Deep exploration of relational database integration, JDBC connection pooling, JPA, and Hibernate ORM query optimization.',
    coverKey: 'algorithms',
  },
  {
    title: 'Clean Code: A Handbook of Agile Software Craftsmanship',
    author: 'Robert C. Martin',
    isbn: '978-0132350884',
    category: 'Software Engineering',
    publishedYear: 2008,
    shelfLocation: 'QA-76.76-M37',
    totalCopies: 5,
    summary:
      'Principles, patterns, and case studies for writing readable, maintainable, and testable object-oriented software.',
    coverKey: 'typographic',
  },
  {
    title: 'Designing Data-Intensive Applications',
    author: 'Martin Kleppmann',
    isbn: '978-1449373320',
    category: 'Computer Science',
    publishedYear: 2017,
    shelfLocation: 'QA-76.9-K54',
    totalCopies: 3,
    summary:
      'Foundations of reliable, scalable, and maintainable distributed data systems, storage engines, transactions, and consistency.',
    coverKey: 'science',
  },
  {
    title: 'Introduction to Algorithms',
    author: 'Thomas H. Cormen, Charles E. Leiserson',
    isbn: '978-0262046305',
    category: 'Mathematics',
    publishedYear: 2022,
    shelfLocation: 'QA-76.6-C66',
    totalCopies: 4,
    summary:
      'Comprehensive reference covering data structures, graph algorithms, dynamic programming, and computational complexity.',
    coverKey: 'science',
  },
  {
    title: 'A Pattern Language: Towns, Buildings, Construction',
    author: 'Christopher Alexander',
    isbn: '978-0195019193',
    category: 'Architecture & Design',
    publishedYear: 1977,
    shelfLocation: 'NA-2500-A43',
    totalCopies: 2,
    summary:
      'Foundational architectural treatise introducing 253 interconnected spatial patterns that inspired software design patterns.',
    coverKey: 'architecture',
  },
  {
    title: 'The Architecture of the City',
    author: 'Aldo Rossi',
    isbn: '978-0262680431',
    category: 'Architecture & Design',
    publishedYear: 1982,
    shelfLocation: 'NA-9031-R67',
    totalCopies: 2,
    summary:
      'Seminal urban theory examining collective memory, architectural typology, and the historical evolution of civic spaces.',
    coverKey: 'architecture',
  },
  {
    title: 'The Name of the Rose',
    author: 'Umberto Eco',
    isbn: '978-0544176560',
    category: 'Literature & History',
    publishedYear: 1980,
    shelfLocation: 'PQ-4865-C6',
    totalCopies: 3,
    summary:
      'Historical mystery set in a fourteenth-century monastery famed for its labyrinthine library and forbidden manuscripts.',
    coverKey: 'literature',
  },
  {
    title: 'The Structure of Scientific Revolutions',
    author: 'Thomas S. Kuhn',
    isbn: '978-0226458120',
    category: 'Philosophy',
    publishedYear: 1962,
    shelfLocation: 'Q-175-K95',
    totalCopies: 3,
    summary:
      'Landmark analysis of paradigm shifts and how scientific communities transform foundational models of knowledge.',
    coverKey: 'literature',
  },
  {
    title: 'Thinking, Fast and Slow',
    author: 'Daniel Kahneman',
    isbn: '978-0374533557',
    category: 'Economics',
    publishedYear: 2011,
    shelfLocation: 'BF-441-K23',
    totalCopies: 4,
    summary:
      'Investigation of the two systems governing human judgment, cognitive heuristics, risk assessment, and decision-making.',
    coverKey: 'typographic',
  },
];

export async function seedStarterCatalog(adminUid: string): Promise<number> {
  const batch = writeBatch(db);
  for (let i = 0; i < STARTER_CATALOG.length; i++) {
    const item = STARTER_CATALOG[i];
    const bookId = `book-seed-${Date.now()}-${i + 1}`;
    const ref = doc(db, 'books', bookId);
    batch.set(ref, {
      title: item.title,
      author: item.author,
      isbn: item.isbn,
      category: item.category,
      publishedYear: item.publishedYear,
      shelfLocation: item.shelfLocation,
      totalCopies: item.totalCopies,
      availableCopies: item.totalCopies,
      summary: item.summary,
      coverKey: item.coverKey,
      isCatalogVisible: true,
      lastLoanId: '',
      createdBy: adminUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
    return STARTER_CATALOG.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'books');
  }
}

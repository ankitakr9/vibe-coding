import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  Place,
  PlaceCategory,
  PlaceFormInput,
  PlaceStatus,
  PreferredCategory,
  PriceTier,
  Review,
  SavedPlace,
  SCHEMA_LIMITS,
  SCHEMA_PATTERNS,
  slugifyPlaceId,
  UserProfile,
} from '../types/cityGuide';
import { STARTER_PLACES } from '../data/starterPlaces';

function toDate(value: unknown): Date | null {
  if (value instanceof Timestamp) {
    return value.toDate();
  }
  if (value instanceof Date) {
    return value;
  }
  return null;
}

function clampString(val: string, max: number): string {
  return val.trim().slice(0, max);
}

export function validatePlaceInput(input: PlaceFormInput): string | null {
  const name = input.name.trim();
  const city = input.city.trim();
  const neighborhood = input.neighborhood.trim();
  const address = input.address.trim();
  const summary = input.summary.trim();
  const description = input.description.trim();
  const hours = input.hours.trim();
  const imageUrl = input.imageUrl.trim();
  const website = input.website.trim();

  if (name.length < SCHEMA_LIMITS.placeName.min || name.length > SCHEMA_LIMITS.placeName.max) {
    return `Name must be between ${SCHEMA_LIMITS.placeName.min} and ${SCHEMA_LIMITS.placeName.max} characters.`;
  }
  if (city.length < SCHEMA_LIMITS.city.min || city.length > SCHEMA_LIMITS.city.max) {
    return `City must be between ${SCHEMA_LIMITS.city.min} and ${SCHEMA_LIMITS.city.max} characters.`;
  }
  if (
    neighborhood.length < SCHEMA_LIMITS.neighborhood.min ||
    neighborhood.length > SCHEMA_LIMITS.neighborhood.max
  ) {
    return `Neighborhood must be between ${SCHEMA_LIMITS.neighborhood.min} and ${SCHEMA_LIMITS.neighborhood.max} characters.`;
  }
  if (address.length < SCHEMA_LIMITS.address.min || address.length > SCHEMA_LIMITS.address.max) {
    return `Address must be between ${SCHEMA_LIMITS.address.min} and ${SCHEMA_LIMITS.address.max} characters.`;
  }
  if (summary.length < SCHEMA_LIMITS.summary.min || summary.length > SCHEMA_LIMITS.summary.max) {
    return `Summary must be between ${SCHEMA_LIMITS.summary.min} and ${SCHEMA_LIMITS.summary.max} characters.`;
  }
  if (
    description.length < SCHEMA_LIMITS.description.min ||
    description.length > SCHEMA_LIMITS.description.max
  ) {
    return `Description must be between ${SCHEMA_LIMITS.description.min} and ${SCHEMA_LIMITS.description.max} characters.`;
  }
  if (hours.length < SCHEMA_LIMITS.hours.min || hours.length > SCHEMA_LIMITS.hours.max) {
    return `Opening hours must be between ${SCHEMA_LIMITS.hours.min} and ${SCHEMA_LIMITS.hours.max} characters.`;
  }
  if (Number.isNaN(input.rating) || input.rating < 1 || input.rating > 5) {
    return 'Rating must be between 1.0 and 5.0.';
  }
  if (imageUrl && (imageUrl.length > SCHEMA_LIMITS.imageUrlMax || !SCHEMA_PATTERNS.imageUrl.test(imageUrl))) {
    return 'Image URL must be an empty string, a bundled asset path, or a valid https:// URL.';
  }
  if (website && (website.length > SCHEMA_LIMITS.websiteMax || !SCHEMA_PATTERNS.website.test(website))) {
    return 'Website must start with https:// or be left blank.';
  }
  if (input.highlights.length > SCHEMA_LIMITS.highlightsMaxCount) {
    return `You can include up to ${SCHEMA_LIMITS.highlightsMaxCount} highlights.`;
  }
  return null;
}

function sanitizePlacePayload(input: PlaceFormInput) {
  const sanitizedHighlights = input.highlights
    .map((item) => clampString(item, SCHEMA_LIMITS.highlightItem.max))
    .filter((item) => item.length >= SCHEMA_LIMITS.highlightItem.min)
    .slice(0, SCHEMA_LIMITS.highlightsMaxCount);

  return {
    name: clampString(input.name, SCHEMA_LIMITS.placeName.max),
    category: input.category as PlaceCategory,
    city: clampString(input.city, SCHEMA_LIMITS.city.max),
    neighborhood: clampString(input.neighborhood, SCHEMA_LIMITS.neighborhood.max),
    address: clampString(input.address, SCHEMA_LIMITS.address.max),
    summary: clampString(input.summary, SCHEMA_LIMITS.summary.max),
    description: clampString(input.description, SCHEMA_LIMITS.description.max),
    priceTier: input.priceTier as PriceTier,
    rating: Math.min(5, Math.max(1, Math.round(input.rating * 10) / 10)),
    hours: clampString(input.hours, SCHEMA_LIMITS.hours.max),
    highlights: sanitizedHighlights,
    imageUrl: clampString(input.imageUrl, SCHEMA_LIMITS.imageUrlMax),
    website: clampString(input.website, SCHEMA_LIMITS.websiteMax),
    featured: Boolean(input.featured),
    status: input.status as PlaceStatus,
  };
}

function mapDocToPlace(id: string, data: Record<string, unknown>): Place {
  return {
    id,
    name: String(data.name ?? ''),
    category: (data.category as PlaceCategory) ?? 'attraction',
    city: String(data.city ?? ''),
    neighborhood: String(data.neighborhood ?? ''),
    address: String(data.address ?? ''),
    summary: String(data.summary ?? ''),
    description: String(data.description ?? ''),
    priceTier: (data.priceTier as PriceTier) ?? '$$',
    rating: typeof data.rating === 'number' ? data.rating : 4.5,
    hours: String(data.hours ?? ''),
    highlights: Array.isArray(data.highlights) ? data.highlights.map(String) : [],
    imageUrl: String(data.imageUrl ?? ''),
    website: String(data.website ?? ''),
    featured: Boolean(data.featured),
    status: (data.status as PlaceStatus) ?? 'published',
    createdBy: String(data.createdBy ?? ''),
    createdAt: toDate(data.createdAt),
    updatedAt: toDate(data.updatedAt),
    isPreviewOnly: false,
  };
}

export async function listPublishedPlaces(): Promise<Place[]> {
  const path = 'places';
  try {
    const q = query(collection(db, path), where('status', '==', 'published'), limit(60));
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapDocToPlace(d.id, d.data()));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function listAllPlacesForAdmin(): Promise<Place[]> {
  const path = 'places';
  try {
    const q = query(collection(db, path), limit(100));
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapDocToPlace(d.id, d.data()));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createPlace(input: PlaceFormInput, adminUid: string): Promise<Place> {
  const validationError = validatePlaceInput(input);
  if (validationError) {
    throw new Error(validationError);
  }
  const clean = sanitizePlacePayload(input);
  const placeId = slugifyPlaceId(clean.city, clean.name);
  const path = `places/${placeId}`;
  try {
    const now = serverTimestamp();
    await setDoc(doc(db, 'places', placeId), {
      ...clean,
      createdBy: adminUid,
      createdAt: now,
      updatedAt: now,
    });
    return {
      id: placeId,
      ...clean,
      createdBy: adminUid,
      createdAt: new Date(),
      updatedAt: new Date(),
      isPreviewOnly: false,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updatePlace(placeId: string, input: PlaceFormInput): Promise<void> {
  const validationError = validatePlaceInput(input);
  if (validationError) {
    throw new Error(validationError);
  }
  const clean = sanitizePlacePayload(input);
  const path = `places/${placeId}`;
  try {
    await updateDoc(doc(db, 'places', placeId), {
      ...clean,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deletePlace(placeId: string): Promise<void> {
  const path = `places/${placeId}`;
  try {
    await deleteDoc(doc(db, 'places', placeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function seedStarterPlaces(adminUid: string): Promise<number> {
  const path = 'places';
  try {
    const existingSnap = await getDocs(query(collection(db, path), limit(1)));
    if (!existingSnap.empty) {
      return 0;
    }
    const batch = writeBatch(db);
    for (const item of STARTER_PLACES) {
      const ref = doc(db, path, item.id);
      const now = serverTimestamp();
      batch.set(ref, {
        name: item.name,
        category: item.category,
        city: item.city,
        neighborhood: item.neighborhood,
        address: item.address,
        summary: item.summary,
        description: item.description,
        priceTier: item.priceTier,
        rating: item.rating,
        hours: item.hours,
        highlights: item.highlights,
        imageUrl: item.imageUrl,
        website: item.website,
        featured: item.featured,
        status: 'published',
        createdBy: adminUid,
        createdAt: now,
        updatedAt: now,
      });
    }
    await batch.commit();
    return STARTER_PLACES.length;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function listPlaceReviews(placeId: string): Promise<Review[]> {
  const path = `places/${placeId}/reviews`;
  try {
    const q = query(collection(db, path), where('status', '==', 'visible'), limit(30));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          placeId: String(data.placeId ?? placeId),
          authorId: String(data.authorId ?? ''),
          authorName: String(data.authorName ?? 'Traveler'),
          rating: typeof data.rating === 'number' ? data.rating : 5,
          comment: String(data.comment ?? ''),
          visitDate: String(data.visitDate ?? ''),
          status: (data.status as 'visible' | 'hidden') ?? 'visible',
          createdAt: toDate(data.createdAt),
          updatedAt: toDate(data.updatedAt),
        };
      })
      .sort((a, b) => (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createReview(params: {
  placeId: string;
  authorId: string;
  authorName: string;
  rating: number;
  comment: string;
  visitDate: string;
}): Promise<Review> {
  const comment = clampString(params.comment, SCHEMA_LIMITS.reviewComment.max);
  const authorName = clampString(params.authorName || 'Traveler', SCHEMA_LIMITS.reviewAuthorName.max);
  const visitDate = SCHEMA_PATTERNS.visitDate.test(params.visitDate)
    ? params.visitDate
    : new Date().toISOString().slice(0, 7);

  if (comment.length < SCHEMA_LIMITS.reviewComment.min) {
    throw new Error(`Review comment must be at least ${SCHEMA_LIMITS.reviewComment.min} characters.`);
  }

  const reviewId = `rev_${params.authorId.slice(0, 12)}_${Date.now()}`;
  const path = `places/${params.placeId}/reviews/${reviewId}`;
  try {
    const now = serverTimestamp();
    const rating = Math.min(5, Math.max(1, Math.round(params.rating)));
    await setDoc(doc(db, 'places', params.placeId, 'reviews', reviewId), {
      placeId: params.placeId,
      authorId: params.authorId,
      authorName,
      rating,
      comment,
      visitDate,
      status: 'visible',
      createdAt: now,
      updatedAt: now,
    });
    return {
      id: reviewId,
      placeId: params.placeId,
      authorId: params.authorId,
      authorName,
      rating,
      comment,
      visitDate,
      status: 'visible',
      createdAt: new Date(),
      updatedAt: new Date(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteReview(placeId: string, reviewId: string): Promise<void> {
  const path = `places/${placeId}/reviews/${reviewId}`;
  try {
    await deleteDoc(doc(db, 'places', placeId, 'reviews', reviewId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function checkAdminDocument(uid: string): Promise<boolean> {
  const path = `admins/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) {
      return null;
    }
    const data = snap.data();
    return {
      uid: String(data.uid ?? uid),
      displayName: String(data.displayName ?? ''),
      homeCity: String(data.homeCity ?? ''),
      preferredCategory: (data.preferredCategory as PreferredCategory) ?? 'all',
      bio: String(data.bio ?? ''),
      createdAt: toDate(data.createdAt),
      updatedAt: toDate(data.updatedAt),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function upsertUserProfile(params: {
  uid: string;
  email: string;
  displayName: string;
  homeCity: string;
  preferredCategory: PreferredCategory;
  bio: string;
  isNew: boolean;
}): Promise<UserProfile> {
  const displayName = clampString(params.displayName || 'Traveler', SCHEMA_LIMITS.displayName.max);
  const homeCity = clampString(params.homeCity, SCHEMA_LIMITS.homeCityMax);
  const bio = clampString(params.bio, SCHEMA_LIMITS.bioMax);
  const profilePath = `users/${params.uid}`;
  const privatePath = `users/${params.uid}/private/info`;

  try {
    const profileRef = doc(db, 'users', params.uid);
    const privateRef = doc(db, 'users', params.uid, 'private', 'info');

    if (params.isNew) {
      const now = serverTimestamp();
      await setDoc(profileRef, {
        uid: params.uid,
        displayName,
        homeCity,
        preferredCategory: params.preferredCategory,
        bio,
        createdAt: now,
        updatedAt: now,
      });

      if (params.email) {
        try {
          const privSnap = await getDoc(privateRef);
          if (!privSnap.exists()) {
            await setDoc(privateRef, {
              uid: params.uid,
              email: clampString(params.email, 160),
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
        } catch (privErr) {
          handleFirestoreError(privErr, OperationType.WRITE, privatePath);
        }
      }
    } else {
      await updateDoc(profileRef, {
        displayName,
        homeCity,
        preferredCategory: params.preferredCategory,
        bio,
        updatedAt: serverTimestamp(),
      });
    }

    return {
      uid: params.uid,
      displayName,
      homeCity,
      preferredCategory: params.preferredCategory,
      bio,
      updatedAt: new Date(),
    };
  } catch (error) {
    handleFirestoreError(error, params.isNew ? OperationType.CREATE : OperationType.UPDATE, profilePath);
  }
}

export async function listSavedPlaces(userId: string): Promise<SavedPlace[]> {
  const path = `users/${userId}/savedPlaces`;
  try {
    const q = query(collection(db, path), where('userId', '==', userId), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        userId: String(data.userId ?? userId),
        placeId: String(data.placeId ?? d.id),
        placeName: String(data.placeName ?? ''),
        placeCity: String(data.placeCity ?? ''),
        placeCategory: (data.placeCategory as PlaceCategory) ?? 'attraction',
        note: String(data.note ?? ''),
        createdAt: toDate(data.createdAt),
        updatedAt: toDate(data.updatedAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function savePlaceToItinerary(
  userId: string,
  place: Place,
  note: string,
  existsAlready: boolean
): Promise<SavedPlace> {
  const cleanNote = clampString(note, SCHEMA_LIMITS.savedNoteMax);
  const path = `users/${userId}/savedPlaces/${place.id}`;
  try {
    const ref = doc(db, 'users', userId, 'savedPlaces', place.id);
    if (existsAlready) {
      await updateDoc(ref, {
        placeName: clampString(place.name, SCHEMA_LIMITS.placeName.max),
        placeCity: clampString(place.city, SCHEMA_LIMITS.city.max),
        placeCategory: place.category,
        note: cleanNote,
        updatedAt: serverTimestamp(),
      });
    } else {
      const now = serverTimestamp();
      await setDoc(ref, {
        userId,
        placeId: place.id,
        placeName: clampString(place.name, SCHEMA_LIMITS.placeName.max),
        placeCity: clampString(place.city, SCHEMA_LIMITS.city.max),
        placeCategory: place.category,
        note: cleanNote,
        createdAt: now,
        updatedAt: now,
      });
    }
    return {
      userId,
      placeId: place.id,
      placeName: place.name,
      placeCity: place.city,
      placeCategory: place.category,
      note: cleanNote,
      updatedAt: new Date(),
    };
  } catch (error) {
    handleFirestoreError(error, existsAlready ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function removeSavedPlace(userId: string, placeId: string): Promise<void> {
  const path = `users/${userId}/savedPlaces/${placeId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'savedPlaces', placeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

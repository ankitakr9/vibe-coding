export type PlaceCategory = 'hotel' | 'restaurant' | 'attraction';
export type PriceTier = '$' | '$$' | '$$$' | '$$$$';
export type PlaceStatus = 'published' | 'archived';
export type ReviewStatus = 'visible' | 'hidden';
export type PreferredCategory = 'all' | PlaceCategory;

export const SCHEMA_LIMITS = {
  id: { min: 1, max: 128 },
  placeName: { min: 2, max: 100 },
  city: { min: 2, max: 60 },
  neighborhood: { min: 2, max: 80 },
  address: { min: 4, max: 160 },
  summary: { min: 10, max: 240 },
  description: { min: 20, max: 1600 },
  hours: { min: 2, max: 80 },
  highlightItem: { min: 1, max: 60 },
  highlightsMaxCount: 6,
  imageUrlMax: 300,
  websiteMax: 200,
  reviewAuthorName: { min: 1, max: 80 },
  reviewComment: { min: 5, max: 600 },
  displayName: { min: 1, max: 80 },
  homeCityMax: 60,
  bioMax: 240,
  savedNoteMax: 240,
} as const;

export const SCHEMA_PATTERNS = {
  id: /^[a-zA-Z0-9_-]+$/,
  imageUrl: /^(|\/src\/assets\/images\/[a-zA-Z0-9_\-.]+|https:\/\/[a-zA-Z0-9\-.]+\/.*)$/,
  website: /^(|https:\/\/[a-zA-Z0-9\-.]+(\/.*)?)$/,
  visitDate: /^[0-9]{4}-[0-9]{2}$/,
} as const;

export interface Place {
  id: string;
  name: string;
  category: PlaceCategory;
  city: string;
  neighborhood: string;
  address: string;
  summary: string;
  description: string;
  priceTier: PriceTier;
  rating: number;
  hours: string;
  highlights: string[];
  imageUrl: string;
  website: string;
  featured: boolean;
  status: PlaceStatus;
  createdBy: string;
  createdAt?: Date | null;
  updatedAt?: Date | null;
  isPreviewOnly?: boolean;
}

export interface PlaceFormInput {
  name: string;
  category: PlaceCategory;
  city: string;
  neighborhood: string;
  address: string;
  summary: string;
  description: string;
  priceTier: PriceTier;
  rating: number;
  hours: string;
  highlights: string[];
  imageUrl: string;
  website: string;
  featured: boolean;
  status: PlaceStatus;
}

export interface Review {
  id: string;
  placeId: string;
  authorId: string;
  authorName: string;
  rating: number;
  comment: string;
  visitDate: string;
  status: ReviewStatus;
  createdAt?: Date | null;
  updatedAt?: Date | null;
}

export interface UserProfile {
  uid: string;
  displayName: string;
  homeCity: string;
  preferredCategory: PreferredCategory;
  bio: string;
  createdAt?: Date | null;
  updatedAt?: Date | null;
}

export interface SavedPlace {
  userId: string;
  placeId: string;
  placeName: string;
  placeCity: string;
  placeCategory: PlaceCategory;
  note: string;
  createdAt?: Date | null;
  updatedAt?: Date | null;
}

export const CATEGORY_LABELS: Record<PlaceCategory, string> = {
  hotel: 'Hotel',
  restaurant: 'Restaurant',
  attraction: 'Attraction',
};

export const CATEGORY_PLURAL_LABELS: Record<PlaceCategory, string> = {
  hotel: 'Hotels',
  restaurant: 'Restaurants',
  attraction: 'Attractions',
};

export function isSafeExternalUrl(url: string): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function slugifyPlaceId(city: string, name: string): string {
  const base = `${city}-${name}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
  const suffix = Math.random().toString(36).slice(2, 6);
  const combined = base ? `${base}-${suffix}` : `place-${Date.now()}`;
  return combined.slice(0, 120);
}

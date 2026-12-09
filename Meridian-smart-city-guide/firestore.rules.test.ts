/**
 * Payload-First Security TDD specification for Meridian Smart City Guide.
 * Verifies that all "Dirty Dozen" adversarial payloads are rejected by firestore.rules.
 */

export interface AdversarialTestCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  auth: {
    uid: string;
    email?: string;
    email_verified?: boolean;
  } | null;
  payload?: Record<string, unknown>;
  expectedResult: 'PERMISSION_DENIED';
  enforcedByPillar: string;
}

export const dirtyDozenPayloads: AdversarialTestCase[] = [
  {
    id: 1,
    name: 'Non-Admin Place Creation',
    operation: 'create',
    path: '/places/unauthorized-hotel',
    auth: { uid: 'traveler_01', email: 'traveler@example.com', email_verified: true },
    payload: {
      name: 'Rogue Hotel',
      category: 'hotel',
      city: 'Zurich',
      neighborhood: 'Old Town',
      address: '10 Fake St',
      summary: 'Unauthorized listing creation test.',
      description: 'Attempting to insert a hotel without admin privileges.',
      priceTier: '$$$',
      rating: 4.5,
      hours: '24 Hours',
      highlights: ['Test'],
      imageUrl: '',
      website: '',
      featured: false,
      status: 'published',
      createdBy: 'traveler_01',
    },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByPillar: 'Tiered Identity Logic (isAdmin gate)',
  },
  {
    id: 2,
    name: 'Shadow Field Injection on Place',
    operation: 'create',
    path: '/places/shadow-hotel',
    auth: { uid: 'admin_01', email: 'ak95349135@gmail.com', email_verified: true },
    payload: {
      name: 'Shadow Hotel',
      category: 'hotel',
      city: 'Zurich',
      neighborhood: 'Old Town',
      address: '10 Limmatquai',
      summary: 'Valid summary with extra shadow field.',
      description: 'Valid description attempting to smuggle an undeclared property.',
      priceTier: '$$$$',
      rating: 4.8,
      hours: '24 Hours',
      highlights: ['Spa'],
      imageUrl: '',
      website: '',
      featured: true,
      status: 'published',
      createdBy: 'admin_01',
      isVerifiedByCity: true,
    },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByPillar: 'Validation Blueprints (hasOnly key allowlist)',
  },
  {
    id: 3,
    name: 'Spoofed Unverified Admin Email',
    operation: 'create',
    path: '/places/spoofed-admin-place',
    auth: { uid: 'attacker_01', email: 'ak95349135@gmail.com', email_verified: false },
    payload: { name: 'Spoofed Listing' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByPillar: 'Verified Users (email_verified == true)',
  },
  {
    id: 4,
    name: 'ID Poisoning Attack',
    operation: 'create',
    path: `/places/${'x'.repeat(150)}`,
    auth: { uid: 'admin_01', email: 'ak95349135@gmail.com', email_verified: true },
    payload: { name: 'Oversized ID' },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByPillar: 'Path Variable Hardening (isValidId)',
  },
  {
    id: 5,
    name: 'Client Timestamp Forgery',
    operation: 'create',
    path: '/places/backdated-place',
    auth: { uid: 'admin_01', email: 'ak95349135@gmail.com', email_verified: true },
    payload: {
      name: 'Backdated Cafe',
      createdAt: '2020-01-01T00:00:00Z',
      updatedAt: '2020-01-01T00:00:00Z',
    },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByPillar: 'Temporal Integrity (request.time enforcement)',
  },
  {
    id: 6,
    name: 'Self-Assigned Admin Role Escalation',
    operation: 'create',
    path: '/users/traveler_01',
    auth: { uid: 'traveler_01', email: 'traveler@example.com', email_verified: true },
    payload: {
      uid: 'traveler_01',
      displayName: 'Traveler',
      homeCity: 'Lisbon',
      preferredCategory: 'all',
      bio: 'Hello',
      role: 'admin',
      isAdmin: true,
    },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByPillar: 'Prevent Self-Assigned Roles + hasOnly',
  },
  {
    id: 7,
    name: 'Cross-User PII Read',
    operation: 'get',
    path: '/users/traveler_01/private/info',
    auth: { uid: 'traveler_02', email: 'other@example.com', email_verified: true },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByPillar: 'PII Isolation (Split Collection)',
  },
  {
    id: 8,
    name: 'Orphaned Review Creation',
    operation: 'create',
    path: '/places/nonexistent-place/reviews/rev-orphan',
    auth: { uid: 'traveler_01', email: 'traveler@example.com', email_verified: true },
    payload: {
      placeId: 'nonexistent-place',
      authorId: 'traveler_01',
      authorName: 'Traveler One',
      rating: 5,
      comment: 'Trying to create a review on a missing parent place.',
      visitDate: '2026-11',
      status: 'visible',
    },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByPillar: 'Master Gate (parent exists & published)',
  },
  {
    id: 9,
    name: 'Review Author Spoofing',
    operation: 'create',
    path: '/places/zurich-badrutt-house/reviews/rev-spoof',
    auth: { uid: 'traveler_01', email: 'traveler@example.com', email_verified: true },
    payload: {
      placeId: 'zurich-badrutt-house',
      authorId: 'traveler_02',
      authorName: 'Impersonated User',
      rating: 1,
      comment: 'Spoofing another traveler UID.',
      visitDate: '2026-11',
      status: 'visible',
    },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByPillar: 'Identity Integrity (authorId == request.auth.uid)',
  },
  {
    id: 10,
    name: 'Review Moderation State Bypass',
    operation: 'update',
    path: '/places/zurich-badrutt-house/reviews/rev-hidden',
    auth: { uid: 'traveler_01', email: 'traveler@example.com', email_verified: true },
    payload: {
      status: 'visible',
    },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByPillar: 'Terminal State Locking + Action-Based Update',
  },
  {
    id: 11,
    name: 'Value Poisoning on Update',
    operation: 'update',
    path: '/places/zurich-badrutt-house/reviews/rev-01',
    auth: { uid: 'traveler_01', email: 'traveler@example.com', email_verified: true },
    payload: {
      comment: 'A'.repeat(2000),
    },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByPillar: 'Validation Blueprints (isValidReview on update)',
  },
  {
    id: 12,
    name: 'Blanket List Scraping on Private Saved Places',
    operation: 'list',
    path: '/users/traveler_01/savedPlaces',
    auth: { uid: 'traveler_02', email: 'other@example.com', email_verified: true },
    expectedResult: 'PERMISSION_DENIED',
    enforcedByPillar: 'Secure List Queries (Query Enforcer)',
  },
];

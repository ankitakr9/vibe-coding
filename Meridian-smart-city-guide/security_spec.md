# Security Specification — Meridian Smart City Guide

## 1. Data Invariants
1. **Default Deny**: Any unmatched Firestore path is denied for all reads and writes.
2. **Admin-Only Catalog Mutations**: Only verified admins (`request.auth.token.email_verified == true` and either bootstrapped owner email `ak95349135@gmail.com` or existing `/admins/{uid}` document) may create, update, or delete `/places/{placeId}`.
3. **Public Published Scope Only**: Non-admin `get` and `list` operations on `/places/{placeId}` strictly require `resource.data.status == 'published'`. Archived entries are visible only to admins.
4. **Master Gate for Reviews**: A review at `/places/{placeId}/reviews/{reviewId}` can only be created if the parent place exists and has `status == 'published'`, `authorId == request.auth.uid`, `placeId == placeId`, and the user's email is verified.
5. **PII Isolation (Split Collection)**: User email is stored exclusively in `/users/{userId}/private/info` and readable/writable only by `isOwner(userId)` or `isAdmin()`. `/users/{userId}` holds non-PII preferences and forbids any `role`/`isAdmin` shadow keys.
6. **Master Gate for Saved Places**: A saved place at `/users/{userId}/savedPlaces/{placeId}` can only be created by `isOwner(userId)` when the referenced `/places/{placeId}` exists and is published.
7. **Temporal & Immutable Field Integrity**: `createdAt`, `createdBy`, `authorId`, `placeId`, `userId`, and `uid` are immutable on update; `createdAt == request.time` on create and `updatedAt == request.time` on create and update.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Non-Admin Place Creation**: Standard verified user attempts `create` on `/places/hotel-1`. Expected: `PERMISSION_DENIED`.
2. **Shadow Field Injection on Place**: Admin attempts `create` on `/places/hotel-2` with extra key `"isVerifiedByCity": true`. Expected: `PERMISSION_DENIED`.
3. **Spoofed Unverified Admin Email**: Caller with `email: "ak95349135@gmail.com"` and `email_verified: false` attempts to write `/places/hotel-3`. Expected: `PERMISSION_DENIED`.
4. **ID Poisoning Attack**: Caller attempts `create` with a 200-char or invalid-char document ID `/places/bad id!@#...`. Expected: `PERMISSION_DENIED`.
5. **Client Timestamp Forgery**: Admin attempts `create` on `/places/hotel-4` with backdated `createdAt`. Expected: `PERMISSION_DENIED`.
6. **Self-Assigned Admin Role Escalation**: Standard user attempts `create` on `/admins/{theirUid}` or adds `"role": "admin"` to `/users/{theirUid}`. Expected: `PERMISSION_DENIED`.
7. **Cross-User PII Read**: Authenticated user B attempts `get` on `/users/userA/private/info`. Expected: `PERMISSION_DENIED`.
8. **Orphaned Review Creation**: Verified user attempts `create` on `/places/nonexistent-place/reviews/rev-1`. Expected: `PERMISSION_DENIED`.
9. **Review Author Spoofing**: Verified user A attempts `create` on `/places/zurich-hotel/reviews/rev-2` with `authorId: "userB"`. Expected: `PERMISSION_DENIED`.
10. **Review Status Bypass / Moderation Override**: Review author attempts `update` on a hidden review to set `status: "visible"` or modify immutable `createdAt`. Expected: `PERMISSION_DENIED`.
11. **Value Poisoning on Update**: User updates whitelisted field `comment` with a 2,000-character string or boolean value. Expected: `PERMISSION_DENIED`.
12. **Blanket List Scraping on Private Collections**: Authenticated user B attempts `list` on `/users/userA/savedPlaces` or unfiltered `list` on `/places` including archived items. Expected: `PERMISSION_DENIED`.

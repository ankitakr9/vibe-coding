# Meridian Air — Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants

1. **Identity & Privilege Isolation**: A user can only read or write their own `/users/{userId}` document. Users cannot self-assign admin privileges or write arbitrary fields (`role`, `isAdmin`) to `/users/{userId}` or `/admins/{adminUid}`.
2. **Verified Admin Gate**: Admin privileges require `request.auth.token.email_verified == true` when matching the bootstrapped admin email (`ak95349135@gmail.com`) or an existing record in `/admins/{uid}`.
3. **Public Flight Catalog vs. Admin Operations**: Only flights with `visibility == 'public'` are readable by non-admin callers. Only admins can create, delete, or alter route/price/schedule fields on `/flights/{flightId}`.
4. **Atomic Seat Claiming & No Double Booking**: A booking in `/bookings/{bookingId}` can only be created if its parent `/flights/{flightId}` exists, is not `cancelled`, and the matching `/flights/{flightId}/seats/{seatNumber}` document is created in the same atomic batch (`existsAfter` / `getAfter`).
5. **Bounded Seat Inventory Updates**: Non-admin verified passengers updating `/flights/{flightId}` may ONLY change `['availableSeats', 'updatedAt']` by exactly `-1` (when reserving a seat) or `+1` (when releasing a seat), never negative and never exceeding `totalSeats`.
6. **PII Isolation**: `/bookings/{bookingId}` (containing `passengerName`, `passengerEmail`, `passportNumber`) is strictly readable (`get` and `list`) only by `resource.data.userId == request.auth.uid` or `isAdmin()`. Seat occupancy in `/flights/{flightId}/seats/{seatNumber}` contains zero PII.
7. **Terminal State Locking**: Once a booking reaches `status == 'cancelled'`, non-admin users cannot re-open or modify it.
8. **Temporal Integrity & Path Hardening**: Every document ID path variable is validated with `isValidId()` (`^[a-zA-Z0-9_\-]+$`, `<= 128` chars), and every `createdAt`/`updatedAt`/`reservedAt` field must equal `request.time`.

## 2. The "Dirty Dozen" Adversarial Payloads

| # | Attack Vector | Target Path | Malicious Payload / Action | Expected Result |
| :- | :------------ | :---------- | :------------------------- | :-------------- |
| 1 | Self-Assigned Admin Shadow Field | `/users/userA` (create) | `{ uid: "userA", displayName: "A", email: "a@test.com", isAdmin: true, createdAt: ts, updatedAt: ts }` | `PERMISSION_DENIED` |
| 2 | Unauthorized Admin Creation | `/admins/userA` (create) | `{ uid: "userA", email: "a@test.com", grantedBy: "userA", createdAt: ts }` | `PERMISSION_DENIED` |
| 3 | Unverified Admin Email Spoof | `/flights/FL1` (create) | Auth email `ak95349135@gmail.com` with `email_verified: false` | `PERMISSION_DENIED` |
| 4 | PII Cross-User Read | `/bookings/bk1` (get) | Authenticated as `userB` reading booking owned by `userA` | `PERMISSION_DENIED` |
| 5 | Blanket Booking List Scraping | `/bookings` (list) | Authenticated as `userB` querying without `where('userId', '==', 'userB')` | `PERMISSION_DENIED` |
| 6 | Identity Spoofing on Booking | `/bookings/bk2` (create) | Authenticated as `userB` setting `userId: "userA"` | `PERMISSION_DENIED` |
| 7 | Orphaned Booking Without Seat Lock | `/bookings/bk3` (create) | Creating `/bookings/bk3` without creating `/flights/FL1/seats/4A` in the same batch | `PERMISSION_DENIED` |
| 8 | Flight Fare Tampering by Passenger | `/flights/FL1` (update) | Non-admin changing `economyPrice: 1` alongside `availableSeats` | `PERMISSION_DENIED` |
| 9 | Flight Seat Count Manipulation | `/flights/FL1` (update) | Non-admin decrementing `availableSeats` by 10 instead of 1 | `PERMISSION_DENIED` |
| 10 | Re-opening Cancelled Booking | `/bookings/bk1` (update) | Owner changing `status` from `'cancelled'` back to `'confirmed'` | `PERMISSION_DENIED` |
| 11 | Path ID Poisoning (Oversized ID) | `/bookings/<200-char-id>` (create) | Document ID exceeding 128 characters or containing invalid chars | `PERMISSION_DENIED` |
| 12 | Client Timestamp Forgery | `/bookings/bk4` (create) | Supplying backdated client `createdAt` instead of `serverTimestamp()` (`request.time`) | `PERMISSION_DENIED` |

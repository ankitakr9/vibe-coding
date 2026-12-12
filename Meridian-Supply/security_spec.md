# Security Specification — Meridian Supply (Firestore Rules)

## 1. Data Invariants

1. **PII Isolation**: User profiles (`/users/{userId}`) and order shipping/email metadata (`/orders/{orderId}`) are strictly readable only by their owning `uid` or a verified Admin. No blanket `isSignedIn()` reads exist anywhere.
2. **Authoritative Admin RBAC**: Admin privilege is granted strictly via `/admins/{uid}` existence or the verified bootstrapped admin email (`ak95349135@gmail.com` with `email_verified == true`). Client users cannot self-assign `role: 'admin'` or modify `/admins`.
3. **Atomic Inventory-Order Sync**: A buyer cannot create an order without an active referenced product having sufficient `stockQuantity`, and the transaction must atomically decrement `products/{productId}.stockQuantity` by the exact ordered `quantity` and verify the product's `unitPrice`.
4. **Atomic Cancellation Stock Restore**: A buyer may only cancel their own order while `status == 'Pending'`, and must atomically restore `products/{productId}.stockQuantity` by the exact order `quantity`.
5. **1:1 Delivered Feedback Lock**: Feedback (`/feedback/{orderId}`) may only be created by the owning buyer for a `Delivered` order whose `feedbackSubmitted` transitions atomically from `false` to `true`.
6. **Terminal State Locking**: Once an order reaches `Cancelled` (or `Delivered` with `feedbackSubmitted == true`), non-admin updates are permanently denied.
7. **Temporal & Volumetric Integrity**: Every `createdAt` and `updatedAt` field must match `request.time`. Every string field enforces strict `.size()` bounds and ID regex validation (`^[a-zA-Z0-9_\-]+$`).

## 2. The "Dirty Dozen" Adversarial Payloads (Must Return PERMISSION_DENIED)

1. **P1 — Self-Admin Escalation**: Non-admin user creates `/users/{uid}` with `{ role: "admin" }`.
2. **P2 — Shadow Field Injection**: Authenticated user updates `/users/{uid}` adding ghost key `isVerifiedAdmin: true`.
3. **P3 — Email Spoofing (Unverified Admin Email)**: User with `email: "ak95349135@gmail.com"` and `email_verified: false` attempts to create `/products/prod-1`.
4. **P4 — Cross-User PII Read**: Buyer A attempts `get` on `/users/{buyerB}` or `/orders/{buyerBOrder}`.
5. **P5 — Unscoped Order Scraping**: Buyer A attempts `list` on `/orders` without `where("buyerId", "==", buyerA)`.
6. **P6 — Arbitrary Stock Tampering**: Buyer attempts to update `/products/prod-1` setting `stockQuantity: 9999` without a linked atomic order transaction.
7. **P7 — Orphaned / Forged-Price Order**: Buyer attempts to create `/orders/ord-1` referencing a nonexistent `productId` or forging `unitPrice: 0.01`.
8. **P8 — State Shortcutting**: Buyer attempts to update `/orders/ord-1` directly from `Pending` to `Delivered`.
9. **P9 — Terminal State Mutation**: Buyer attempts to update `/orders/ord-cancelled` after `status == "Cancelled"`.
10. **P10 — Premature Feedback Submission**: Buyer attempts to create `/feedback/ord-pending` for an order whose `status` is `Pending`.
11. **P11 — Resource Poisoning (Oversized ID / Comment)**: Attacker attempts write to `/products/<200-char-id>` or feedback with 2000-char `comment`.
12. **P12 — Forged Client Timestamp**: User attempts to create an order with a backdated `createdAt` not equal to `request.time`.

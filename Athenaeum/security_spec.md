# Security Specification & Payload-First TDD (`Athenaeum Library Management System`)

## 1. Data Invariants

1. **Catalog Authority**: Only verified Librarians/Admins (`isAdmin()`) may create, edit metadata on, or delete `/books/{bookId}` records.
2. **Atomic Circulation**:
   - Issuing a book creates `/loans/{loanId}` ONLY if the referenced `/books/{bookId}` exists, has `availableCopies > 0`, and its `availableCopies` is decremented by exactly `1` in the same atomic batch (`getAfter()`).
   - Returning a book transitions `/loans/{loanId}` from `status == 'issued'` to `status == 'returned'` ONLY if `/books/{bookId}` increments `availableCopies` by exactly `1` in the same atomic batch (`getAfter()`).
3. **Terminal State Locking**: Once a loan reaches `status == 'returned'`, a regular member can never modify it again; only an Admin may settle/waive fines.
4. **Zero-Trust Identity & RBAC**:
   - No user may self-assign `role: 'admin'` in `/users/{userId}` or write to `/admins/{adminUid}`.
   - All writes require `request.auth.token.email_verified == true`.
   - Bootstrapped admin check verifies both `request.auth.token.email == 'ak95349135@gmail.com'` AND `request.auth.token.email_verified == true`.
5. **PII Isolation**: Email addresses live exclusively in `/users/{userId}/private/info` and are strictly readable/writable only by the owner (`userId == request.auth.uid`) or an Admin.
6. **Temporal & Structural Integrity**: All `createdAt`, `updatedAt`, `issuedAt`, and `returnedAt` fields must equal `request.time`. Every string enforces explicit `.size()` bounds and IDs match `^[a-zA-Z0-9_\-]+$`.
7. **Secure List Queries**: Every `allow list` rule evaluates `resource.data` directly without `get()`/`exists()` calls.

## 2. The "Dirty Dozen" Adversarial Payloads

| # | Attack Class | Target Path | Adversarial Payload / Action | Expected Result |
|---|---|---|---|---|
| 1 | **Identity Spoofing** | `/loans/loan-evil-1` (`create`) | Member A (`uid-a`) creates a loan with `userId: "uid-b"` | `PERMISSION_DENIED` |
| 2 | **Shadow Field Injection** | `/books/book-1` (`create`) | Admin creates book with extra ghost field `isFeatured: true` | `PERMISSION_DENIED` |
| 3 | **Privilege Escalation (Profile)** | `/users/uid-a` (`create` / `update`) | Member A sets `role: "admin"` on own profile | `PERMISSION_DENIED` |
| 4 | **Privilege Escalation (Admins)** | `/admins/uid-a` (`create`) | Non-admin Member A inserts own UID into `/admins` | `PERMISSION_DENIED` |
| 5 | **Unverified Email Spoof** | `/books/book-2` (`create`) | Token has `email: "ak95349135@gmail.com"`, `email_verified: false` | `PERMISSION_DENIED` |
| 6 | **PII Blanket Read** | `/users/uid-b/private/info` (`get`) | Member A attempts to read Member B's private email doc | `PERMISSION_DENIED` |
| 7 | **Orphaned Loan (Non-Atomic)** | `/loans/loan-orphan` (`create`) | Member A creates loan without decrementing `books.availableCopies` in batch | `PERMISSION_DENIED` |
| 8 | **Inventory Tampering** | `/books/book-1` (`update`) | Member A attempts to modify `title` or jump `availableCopies` by +5 | `PERMISSION_DENIED` |
| 9 | **Terminal State Unlock** | `/loans/loan-returned` (`update`) | Member A tries to change a `returned` loan back to `issued` or zero out `fineAmount` | `PERMISSION_DENIED` |
| 10 | **Resource / ID Poisoning** | `/loans/<200-char-id>` (`create`) | Member A uses an oversized or malformed doc ID (`../bad$id`) | `PERMISSION_DENIED` |
| 11 | **Temporal Forgery** | `/loans/loan-backdate` (`create`) | Member A supplies client-fabricated `issuedAt` in the past instead of `request.time` | `PERMISSION_DENIED` |
| 12 | **Unauthorized Query Scraping** | `/loans` (`list`) | Member A queries all loans without `where('userId', '==', 'uid-a')` | `PERMISSION_DENIED` |

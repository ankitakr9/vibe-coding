# Security Specification — Meridian ATM Simulation System

## 1. Data Invariants

1. **Identity Integrity**: Every user-created `/accounts/{accountId}` document MUST set `ownerUid == request.auth.uid`, `status == 'ACTIVE'`, and `failedPinAttempts == 0`. Users cannot open accounts on behalf of another UID or self-assign administrative privileges.
2. **PII Isolation**: `/accounts/{accountId}` contains PII (`holderName`, `holderEmail`) and credential hashes (`pinHash`, `pinSalt`). `get` and `list` access MUST be strictly limited to the document owner (`resource.data.ownerUid == request.auth.uid`) or a verified administrator.
3. **Zero-Trust Verified Email**: All mutations and privileged reads require `request.auth != null && request.auth.token.email_verified == true`.
4. **Immutable Audit Ledger**: Every `/transactions/{transactionId}` document is strictly append-only (`allow update, delete: if false`). No user or administrator may alter or erase historical financial transactions.
5. **Atomicity Guarantee**: Any financial `/transactions/{transactionId}` creation (`DEPOSIT`, `WITHDRAWAL`, `ADMIN_ADJUSTMENT`) MUST occur in the same atomic batch/transaction as the corresponding `/accounts/{accountId}` balance mutation, verified via `getAfter(...)` matching `balanceAfterCents` and `updatedAt == request.time`.
6. **Balance Arithmetic Integrity**:
   - `DEPOSIT`: `balanceAfterCents == balanceBeforeCents + amountCents` and `amountCents > 0`.
   - `WITHDRAWAL`: `balanceAfterCents == balanceBeforeCents - amountCents`, `amountCents > 0`, and `balanceAfterCents >= 0`.
   - `BALANCE_INQUIRY`: `amountCents == 0` and `balanceAfterCents == balanceBeforeCents`.
   - `ADMIN_ADJUSTMENT`: Restricted strictly to `isAdmin()`.
7. **Lockout & Terminal State Enforcement**: Non-admin account owners CANNOT self-unfreeze (`FROZEN -> ACTIVE`), self-unlock (`LOCKED -> ACTIVE`), or modify any account once `status == 'CLOSED'`.
8. **Temporal Integrity**: `createdAt` on creation and `updatedAt` on updates MUST equal `request.time`. `createdAt`, `accountNumber`, and `ownerUid` are immutable after creation.
9. **Path Variable & Payload Size Hardening**: All document IDs MUST match `^[a-zA-Z0-9_\-]+$` with length `<= 128`. All strings MUST have explicit size bounds and regex validation matching `firebase-blueprint.json`.

## 2. The "Dirty Dozen" Adversarial Payloads

| # | Attack Vector | Collection & Operation | Malicious Payload / Condition | Expected Result |
|---|---------------|------------------------|-------------------------------|-----------------|
| 1 | **Identity Spoofing** | `CREATE /accounts/acc_spoof` as `userA` | `{ "ownerUid": "userB", "accountNumber": "453212345678", ... }` | `PERMISSION_DENIED` |
| 2 | **Shadow Field Injection** | `CREATE /accounts/acc_ghost` as `userA` | Valid `BankAccount` + `{ "isAdmin": true }` | `PERMISSION_DENIED` |
| 3 | **Unverified Admin Email Spoof** | `LIST /accounts` with `email == 'ak95349135@gmail.com'` & `email_verified == false` | Query all accounts without verified token | `PERMISSION_DENIED` |
| 4 | **PII Cross-User Read** | `GET /accounts/acc_userB` as `userA` | Non-owner attempting to read another user's email & PIN hash | `PERMISSION_DENIED` |
| 5 | **Self-Unlock / Self-Unfreeze** | `UPDATE /accounts/acc_locked` as `userA` | `{ "status": "ACTIVE", "failedPinAttempts": 0, "updatedAt": request.time }` on a `LOCKED` account | `PERMISSION_DENIED` |
| 6 | **Terminal State Bypass** | `UPDATE /accounts/acc_closed` as `userA` | `{ "balanceCents": 50000, "updatedAt": request.time }` on a `CLOSED` account | `PERMISSION_DENIED` |
| 7 | **Immutable Field Tampering** | `UPDATE /accounts/acc_userA` as `userA` | `{ "accountNumber": "999999999999", "updatedAt": request.time }` | `PERMISSION_DENIED` |
| 8 | **Ledger Tampering / Deletion** | `UPDATE` or `DELETE /transactions/tx_001` as `admin` or `userA` | `{ "amountCents": 100 }` or `deleteDoc` | `PERMISSION_DENIED` |
| 9 | **Desynchronized Phantom Transaction** | `CREATE /transactions/tx_fake` as `userA` (standalone, no atomic account update) | `{ "type": "DEPOSIT", "amountCents": 100000, "balanceBeforeCents": 5000, "balanceAfterCents": 105000, ... }` | `PERMISSION_DENIED` |
| 10 | **Value Poisoning / Type Mismatch** | `UPDATE /accounts/acc_userA` as `userA` | `{ "balanceCents": "999999", "updatedAt": request.time }` or negative `balanceCents: -500` | `PERMISSION_DENIED` |
| 11 | **ID Poisoning & Oversized Payload** | `CREATE /accounts/<150-char-junk-$id>` as `userA` | Invalid document ID or `memo` string > 200 chars | `PERMISSION_DENIED` |
| 12 | **Admin Privilege Escalation** | `CREATE /admins/userA` as `userA` | `{ "uid": "userA", "email": "a@example.com", "grantedBy": "userA", "createdAt": request.time }` | `PERMISSION_DENIED` |

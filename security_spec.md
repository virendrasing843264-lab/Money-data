# Money Data — Firestore Security Specification

## 1. Data Invariants
1. **Strict Owner Isolation**: All financial records (`transactions`, `udhaar`, `budgets`, `goals`) live under `/users/{userId}` and can only be read, queried, created, updated, or deleted by the verified authenticated owner (`request.auth.uid == userId && request.auth.token.email_verified == true`).
2. **Master Gate Relational Integrity**: Subcollection writes (`transactions`, `udhaar`, `budgets`, `goals`) require the parent `/users/{userId}` profile document to exist via `exists()`.
3. **Immutable Identity & Timestamps**: `userId`/`uid` and `createdAt` can never be altered after creation. `createdAt` on create and `updatedAt` on create/update must equal `request.time`.
4. **Terminal State Locking**: Once an `UdhaarEntry` reaches `status: "settled"` or a `SavingsGoal` reaches `status: "completed"`, further updates are denied.
5. **Path & Payload Volumetric Guards**: Document IDs must match `^[a-zA-Z0-9_\-]+$` (max 128 chars), every string enforces explicit `.size()` bounds, arrays (`customCategories`) cap at 20 elements, and ghost/shadow fields are rejected via `hasOnly()`.
6. **Zero Blanket Listing**: `/users` cannot be listed (`allow list: if false;`), and every subcollection `allow list` enforces `resource.data.userId == request.auth.uid` without `get()`/`exists()` reads.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Identity Spoofing on Transaction Create**: Authenticated as `userA`, attempt to create `/users/userA/transactions/tx1` with `userId: "userB"`. Expected: `PERMISSION_DENIED`.
2. **Cross-User Read (PII Isolation)**: Authenticated as `userB`, attempt to `get` `/users/userA` or `list` `/users/userA/transactions`. Expected: `PERMISSION_DENIED`.
3. **Unverified Email Write**: Authenticated with `email_verified: false`, attempt to create `/users/userA/transactions/tx2`. Expected: `PERMISSION_DENIED`.
4. **Shadow/Ghost Field Injection**: Create a transaction with all valid fields plus `isAdmin: true`. Expected: `PERMISSION_DENIED`.
5. **Orphaned Subcollection Write**: Create `/users/userA/transactions/tx3` before parent `/users/userA` document exists. Expected: `PERMISSION_DENIED`.
6. **ID Poisoning Attack**: Create `/users/userA/transactions/invalid$$id!!` or a 200-char document ID. Expected: `PERMISSION_DENIED`.
7. **String Volumetric Exhaustion**: Create a transaction with a 500-char `note` (max is 240). Expected: `PERMISSION_DENIED`.
8. **Client-Forged Timestamp**: Create a transaction with a hardcoded past `createdAt` instead of `serverTimestamp()`. Expected: `PERMISSION_DENIED`.
9. **Immutable Field Tampering**: Update an existing transaction attempting to change `createdAt` or `userId`. Expected: `PERMISSION_DENIED`.
10. **Terminal State Violation (Udhaar)**: Update an `UdhaarEntry` whose existing `status == "settled"` back to `status: "pending"`. Expected: `PERMISSION_DENIED`.
11. **Terminal State Violation (Savings Goal)**: Update a `SavingsGoal` whose existing `status == "completed"` to modify `currentAmount`. Expected: `PERMISSION_DENIED`.
12. **Array Overflow & Value Poisoning**: Update `UserProfile.customCategories` with 25 items or a non-string first element `[12345]`. Expected: `PERMISSION_DENIED`.

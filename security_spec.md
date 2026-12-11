# Security Specification: PlotPulse (RealtySpecs) Auth & User Data

## 1. Data Invariants

1. **Identity Isolation**: A user may read, create, update, or delete only their own `/users/{userId}` document and `/users/{userId}/scenarios/{scenarioId}` subcollection documents where `userId == request.auth.uid`.
2. **Verified Email Requirement**: All Firestore writes require `request.auth != null && request.auth.token.email_verified == true`.
3. **Immutable Ownership & Timestamps**: `uid`, `role`, `createdAt` on `UserProfile` and `id`, `userId`, `createdAt` on `SavedScenario` cannot be modified after creation, and `createdAt`/`updatedAt` must equal `request.time`.
4. **No Self-Assigned Privilege Escalation**: `UserProfile.role` must equal `'member'` on creation and cannot change on update.
5. **Strict Key & Size Bounds**: Extra/unknown shadow fields are rejected via `hasAll` + `hasOnly` and `affectedKeys().hasOnly(...)`; all string lengths and numeric ranges are strictly bounded.
6. **Master Gate**: A `SavedScenario` under `/users/{userId}/scenarios/{scenarioId}` can only be created when the parent `/users/{userId}` document exists.

## 2. The "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)

1. **Unauthenticated Profile Read/Write**: `request.auth == null` reading or writing `/users/user_1`.
2. **Unverified Email Write**: `request.auth.uid == 'user_1'` with `email_verified: false` creating `/users/user_1`.
3. **Cross-User PII Read**: `request.auth.uid == 'user_2'` reading `/users/user_1`.
4. **UID Spoofing on Create**: `request.auth.uid == 'user_2'` creating `/users/user_1` with `{ uid: 'user_1', ... }`.
5. **Body/Path UID Mismatch**: `request.auth.uid == 'user_1'` creating `/users/user_1` with `{ uid: 'user_2', ... }`.
6. **Role Escalation on Create**: `request.auth.uid == 'user_1'` creating `/users/user_1` with `{ role: 'admin', ... }`.
7. **Shadow Field Injection**: Creating `/users/user_1` with an extra field `{ isAdmin: true }`.
8. **Client-Forged Timestamp**: Creating `/users/user_1` with `createdAt: new Date('2020-01-01')` instead of `request.time`.
9. **Immutable Field Mutation**: Updating `/users/user_1` to change `uid`, `role`, or `createdAt`.
10. **Oversized Display Name / String Poisoning**: Updating `/users/user_1` with `displayName` length 500 (> 80 max).
11. **Path Variable Poisoning**: Creating `/users/user_1/scenarios/invalid$id!with/junk` violating `^[a-zA-Z0-9_-]+$`.
12. **Out-of-Range Numeric Poisoning**: Creating `/users/user_1/scenarios/s1` with `homePrice: -500000` or `interestRate: 999`.

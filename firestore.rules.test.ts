/**
 * Dirty Dozen security rule verification payloads and rule-invariant checks
 * matching security_spec.md and firebase-blueprint.json.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update';
  path: string;
  auth: { uid: string; email_verified: boolean } | null;
  payload?: Record<string, unknown>;
  expectedResult: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_CASES: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Unauthenticated profile read',
    operation: 'get',
    path: 'users/user_1',
    auth: null,
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Unverified email write',
    operation: 'create',
    path: 'users/user_1',
    auth: { uid: 'user_1', email_verified: false },
    payload: {
      uid: 'user_1',
      displayName: 'Unverified User',
      email: 'unverified@example.com',
      preferredLocationId: 'las-vegas-nv',
      preferredDepth: 'short',
      role: 'member',
    },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Cross-user PII read',
    operation: 'get',
    path: 'users/user_1',
    auth: { uid: 'user_2', email_verified: true },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'UID spoofing on create',
    operation: 'create',
    path: 'users/user_1',
    auth: { uid: 'user_2', email_verified: true },
    payload: { uid: 'user_1' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Body/path UID mismatch',
    operation: 'create',
    path: 'users/user_1',
    auth: { uid: 'user_1', email_verified: true },
    payload: { uid: 'user_2' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Role escalation on create',
    operation: 'create',
    path: 'users/user_1',
    auth: { uid: 'user_1', email_verified: true },
    payload: { uid: 'user_1', role: 'admin' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Shadow field injection',
    operation: 'create',
    path: 'users/user_1',
    auth: { uid: 'user_1', email_verified: true },
    payload: { uid: 'user_1', isAdmin: true },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Client-forged timestamp',
    operation: 'create',
    path: 'users/user_1',
    auth: { uid: 'user_1', email_verified: true },
    payload: { uid: 'user_1', createdAt: '2020-01-01T00:00:00Z' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Immutable field mutation',
    operation: 'update',
    path: 'users/user_1',
    auth: { uid: 'user_1', email_verified: true },
    payload: { role: 'admin' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Oversized displayName poisoning',
    operation: 'update',
    path: 'users/user_1',
    auth: { uid: 'user_1', email_verified: true },
    payload: { displayName: 'x'.repeat(500) },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Path variable poisoning',
    operation: 'create',
    path: 'users/user_1/scenarios/invalid$id!',
    auth: { uid: 'user_1', email_verified: true },
    payload: { id: 'invalid$id!' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Out-of-range numeric poisoning',
    operation: 'create',
    path: 'users/user_1/scenarios/s1',
    auth: { uid: 'user_1', email_verified: true },
    payload: { homePrice: -500000, interestRate: 999 },
    expectedResult: 'PERMISSION_DENIED',
  },
];

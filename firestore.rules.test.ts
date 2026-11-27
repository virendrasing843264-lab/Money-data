/**
 * Security Rule Verification Suite — "Dirty Dozen" Payload Tests
 * Documents and verifies that all 12 adversarial payloads against Money Data's
 * Firestore rules return PERMISSION_DENIED when run against the Firebase Emulator.
 */

export interface AdversarialTestCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  actorUid: string;
  emailVerified: boolean;
  payload?: Record<string, unknown>;
  existingDoc?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_TESTS: AdversarialTestCase[] = [
  {
    id: 1,
    name: 'Identity Spoofing on Transaction Create',
    operation: 'create',
    path: '/users/userA/transactions/tx_spoof',
    actorUid: 'userA',
    emailVerified: true,
    payload: {
      userId: 'userB',
      type: 'expense',
      amount: 250,
      category: 'Food',
      paymentMethod: 'UPI',
      note: 'Lunch',
      date: '2026-11-27T12:00',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Cross-User PII Read',
    operation: 'get',
    path: '/users/userA',
    actorUid: 'userB',
    emailVerified: true,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Unverified Email Write',
    operation: 'create',
    path: '/users/userA/transactions/tx_unverified',
    actorUid: 'userA',
    emailVerified: false,
    payload: {
      userId: 'userA',
      type: 'income',
      amount: 5000,
      category: 'Salary',
      paymentMethod: 'Bank Transfer',
      note: 'Bonus',
      date: '2026-11-27T12:00',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Shadow Ghost Field Injection',
    operation: 'create',
    path: '/users/userA/transactions/tx_ghost',
    actorUid: 'userA',
    emailVerified: true,
    payload: {
      userId: 'userA',
      type: 'expense',
      amount: 100,
      category: 'Food',
      paymentMethod: 'Cash',
      note: 'Coffee',
      date: '2026-11-27T12:00',
      isAdmin: true,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Orphaned Subcollection Write Without Parent User Doc',
    operation: 'create',
    path: '/users/userNoParent/transactions/tx_orphan',
    actorUid: 'userNoParent',
    emailVerified: true,
    payload: {
      userId: 'userNoParent',
      type: 'expense',
      amount: 100,
      category: 'Food',
      paymentMethod: 'Cash',
      note: 'Orphan',
      date: '2026-11-27T12:00',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'ID Poisoning Attack',
    operation: 'create',
    path: '/users/userA/transactions/bad$$id!!',
    actorUid: 'userA',
    emailVerified: true,
    payload: {
      userId: 'userA',
      type: 'expense',
      amount: 100,
      category: 'Food',
      paymentMethod: 'UPI',
      note: 'Bad ID',
      date: '2026-11-27T12:00',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'String Volumetric Exhaustion',
    operation: 'create',
    path: '/users/userA/transactions/tx_huge_note',
    actorUid: 'userA',
    emailVerified: true,
    payload: {
      userId: 'userA',
      type: 'expense',
      amount: 100,
      category: 'Food',
      paymentMethod: 'UPI',
      note: 'A'.repeat(500),
      date: '2026-11-27T12:00',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Client-Forged Timestamp',
    operation: 'create',
    path: '/users/userA/transactions/tx_forged_time',
    actorUid: 'userA',
    emailVerified: true,
    payload: {
      userId: 'userA',
      type: 'expense',
      amount: 100,
      category: 'Food',
      paymentMethod: 'UPI',
      note: 'Forged time',
      date: '2026-11-27T12:00',
      createdAt: '2020-01-01T00:00:00Z',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Immutable Field Tampering',
    operation: 'update',
    path: '/users/userA/transactions/tx_existing',
    actorUid: 'userA',
    emailVerified: true,
    payload: {
      userId: 'userB',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Terminal State Violation on Settled Udhaar',
    operation: 'update',
    path: '/users/userA/udhaar/ud_settled',
    actorUid: 'userA',
    emailVerified: true,
    existingDoc: { status: 'settled' },
    payload: { status: 'pending' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Terminal State Violation on Completed Goal',
    operation: 'update',
    path: '/users/userA/goals/goal_done',
    actorUid: 'userA',
    emailVerified: true,
    existingDoc: { status: 'completed' },
    payload: { currentAmount: 0, status: 'active' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Array Overflow & Value Poisoning on Custom Categories',
    operation: 'update',
    path: '/users/userA',
    actorUid: 'userA',
    emailVerified: true,
    payload: {
      customCategories: Array.from({ length: 25 }, (_, i) => `Cat_${i}`),
    },
    expected: 'PERMISSION_DENIED',
  },
];

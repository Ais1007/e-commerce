/**
 * Phase 0 Payload-First Security Test Specification for KENDASTORE Firestore Rules.
 * Run with @firebase/rules-unit-testing against the Firebase Local Emulator Suite:
 *   firebase emulators:exec --only firestore "npx vitest run firestore.rules.test.ts"
 */
export const DIRTY_DOZEN_EXPECTATIONS = [
  { id: 1, case: 'Self-assigned ADMIN role on users create', expected: 'PERMISSION_DENIED' },
  { id: 2, case: 'Role escalation on users update', expected: 'PERMISSION_DENIED' },
  { id: 3, case: 'Ghost field isVerified on users create', expected: 'PERMISSION_DENIED' },
  { id: 4, case: 'Unverified admin email spoof on products create', expected: 'PERMISSION_DENIED' },
  { id: 5, case: 'Invalid/poisoned document ID on products create', expected: 'PERMISSION_DENIED' },
  { id: 6, case: 'Orphan product referencing missing categoryId', expected: 'PERMISSION_DENIED' },
  { id: 7, case: 'Customer updating product price', expected: 'PERMISSION_DENIED' },
  { id: 8, case: 'Cross-user GET on orders/{otherOrderId}', expected: 'PERMISSION_DENIED' },
  { id: 9, case: 'Unscoped LIST query on orders', expected: 'PERMISSION_DENIED' },
  { id: 10, case: 'Order create forged with paymentStatus=PAID', expected: 'PERMISSION_DENIED' },
  { id: 11, case: 'Customer regressing PAID order to PENDING', expected: 'PERMISSION_DENIED' },
  { id: 12, case: 'Forged client timestamp or items.size() > 20', expected: 'PERMISSION_DENIED' },
] as const;

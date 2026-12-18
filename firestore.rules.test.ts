/**
 * Security Rule Verification Suite for FoodShare
 * Covers all "Dirty Dozen" attack payloads defined in security_spec.md.
 * Run with @firebase/rules-unit-testing against Firestore emulator when local emulator is active.
 */

export const DIRTY_DOZEN_CASES = [
  {
    name: '1. Self-Admin Escalation on user creation',
    collection: 'users',
    docId: 'attacker_uid',
    auth: { uid: 'attacker_uid', email_verified: true, email: 'attacker@example.com' },
    payload: {
      uid: 'attacker_uid',
      displayName: 'Attacker',
      role: 'admin',
      status: 'active',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '2. Role tampering to admin on user update',
    collection: 'users',
    docId: 'donor_uid',
    auth: { uid: 'donor_uid', email_verified: true, email: 'donor@example.com' },
    payload: { role: 'admin' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '3. Unverified email spoofing admin account',
    collection: 'contactMessages',
    docId: 'msg_1',
    auth: { uid: 'spoof_uid', email_verified: false, email: 'sivaranjanirajendran1107@gmail.com' },
    operation: 'get',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '4. Shadow field injection on donation create',
    collection: 'donations',
    docId: 'don_shadow',
    auth: { uid: 'donor_uid', email_verified: true, email: 'donor@example.com' },
    payload: { isVerified: true, foodName: 'Rice Bowls' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '5. ID poisoning with invalid characters',
    collection: 'donations',
    docId: 'bad id with spaces!',
    auth: { uid: 'donor_uid', email_verified: true },
    payload: { id: 'bad id with spaces!' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '6. Cross-user PII read on private user subcollection',
    collection: 'users/victim_uid/private',
    docId: 'contact',
    auth: { uid: 'other_uid', email_verified: true },
    operation: 'get',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '7. Donor impersonation on donation create',
    collection: 'donations',
    docId: 'don_impersonate',
    auth: { uid: 'attacker_uid', email_verified: true },
    payload: { id: 'don_impersonate', donorId: 'victim_uid' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '8. Client-forged timestamp on donation create',
    collection: 'donations',
    docId: 'don_forged_time',
    auth: { uid: 'donor_uid', email_verified: true },
    payload: { createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '9. Terminal state reopening on Completed donation by non-admin',
    collection: 'donations',
    docId: 'don_completed',
    auth: { uid: 'donor_uid', email_verified: true },
    payload: { status: 'Available' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '10. Orphan request referencing non-existent donation',
    collection: 'requests',
    docId: 'req_orphan',
    auth: { uid: 'receiver_uid', email_verified: true },
    payload: { id: 'req_orphan', receiverId: 'receiver_uid', donationId: 'non_existent_id' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '11. Unauthorized blanket list query on requests',
    collection: 'requests',
    auth: { uid: 'unrelated_uid', email_verified: true },
    operation: 'list',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '12. Non-admin read on contactMessages',
    collection: 'contactMessages',
    docId: 'msg_1',
    auth: { uid: 'regular_uid', email_verified: true },
    operation: 'get',
    expected: 'PERMISSION_DENIED',
  },
];

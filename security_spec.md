# FoodShare Security Specification

## 1. Data Invariants
1. **Identity & Privilege Isolation**: No user can self-assign `role: 'admin'` on `/users/{userId}` creation or update. Admin status is derived strictly from `/admins/{uid}` or verified bootstrap admin email (`request.auth.token.email == 'sivaranjanirajendran1107@gmail.com' && request.auth.token.email_verified == true`).
2. **PII Isolation**: Emails, phone numbers, and street addresses are isolated in `/users/{userId}/private/{docId}` and `/donations/{donationId}/private/{docId}` (or owner/admin-scoped `/requests/{requestId}` and `/contactMessages/{messageId}`). Public visitors never receive PII.
3. **Donation Integrity**: Every donation must have `safetyConfirmed == true`, `donorId == request.auth.uid`, valid `category`, `servings >= 1`, and server-enforced `createdAt == request.time` / `updatedAt == request.time`.
4. **Terminal State Locking**: Once a donation reaches `status == 'Completed'` or a request reaches `status in ['Rejected', 'Fulfilled']`, non-admin users cannot mutate the document.
5. **Relational Consistency**: Creating a request linked to a `donationId` requires the referenced donation document to exist.
6. **Immutability & Strict Keys**: `uid`, `donorId`, `receiverId`, and `createdAt` cannot be modified after creation. Every write enforces `hasAll` + `hasOnly` (on create) and `affectedKeys().hasOnly(...)` (on update).

## 2. The "Dirty Dozen" Attack Payloads
1. **Self-Admin Escalation**: Creating `/users/attacker` with `role: "admin"` -> DENIED.
2. **Role Tampering on Update**: Updating `/users/uid` changing `role` from `"donor"` to `"admin"` -> DENIED.
3. **Email Spoofing Admin**: Calling admin-only read with unverified email matching admin (`email_verified: false`) -> DENIED.
4. **Shadow Field Injection**: Creating `/donations/d1` with extra ghost field `isVerified: true` -> DENIED.
5. **ID Poisoning**: Creating `/donations/` with 200-char invalid ID containing slashes/spaces -> DENIED.
6. **PII Blanket Read on Private Contact**: Non-owner authenticated user reading `/users/victim/private/contact` -> DENIED.
7. **Donor Impersonation**: Authenticated user creating `/donations/d1` with `donorId: "otherUser"` -> DENIED.
8. **Fake Timestamp**: Creating `/donations/d1` with client-forged `createdAt` in the past -> DENIED.
9. **Terminal State Reopening**: Non-admin updating `/donations/d1` from `status: "Completed"` back to `"Available"` -> DENIED.
10. **Orphan Request Link**: Creating `/requests/r1` referencing non-existent `donationId: "missing_id"` -> DENIED.
11. **Request Scrape (Blanket List)**: Unrelated user listing `/requests` without ownership or admin -> DENIED.
12. **Contact Message Read Leak**: Non-admin user reading `/contactMessages/m1` -> DENIED.

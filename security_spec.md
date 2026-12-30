# Security Specification — Multi-Tenant Chama Platform

## Data Invariants
1. **Strict Tenant Isolation**: A user may only read or mutate documents inside `/chamas/{chamaId}/...` if a membership document exists at `/chamas/{chamaId}/members/{request.auth.uid}`.
2. **PII Isolation**: `/users/{userId}` (containing `email` and `phone`) is strictly readable and writable only by `request.auth.uid == userId`.
3. **No Blanket Lists**: `/chamas`, `/inviteCodes`, and `/users` explicitly forbid collection-wide `list` operations. Users discover their chamas exclusively via `/users/{uid}/chamaMemberships` and join new chamas via direct `get` on `/inviteCodes/{code}`.
4. **Immutable Ownership & Timestamps**: `ownerId`/`createdBy`/`recordedBy` must match `request.auth.uid` on create and cannot change on update; `createdAt` must equal `request.time` on create and remain immutable; `updatedAt` must equal `request.time` on update.
5. **Terminal State Locking**: Disbursed merry-go-round entries, repaid/rejected loans, and disbursed/rejected welfare claims cannot be mutated once terminal.

## Dirty Dozen Adversarial Payloads
1. Unauthenticated read on `/chamas/{chamaId}/contributions/{id}` -> `PERMISSION_DENIED`.
2. Non-member signed-in user calling `list` on `/chamas/{chamaId}/loans` -> `PERMISSION_DENIED`.
3. Non-owner calling `get` on `/users/{otherUid}` (PII scrape) -> `PERMISSION_DENIED`.
4. User spoofing `email_verified: false` attempting to create a `/chamas/{chamaId}` -> `PERMISSION_DENIED`.
5. Shadow field injection (`isAdmin: true`) inside `/chamas/{chamaId}/members/{uid}` create -> `PERMISSION_DENIED`.
6. Owner UID spoofing (`createdBy: "victim-uid"`) when creating a contribution -> `PERMISSION_DENIED`.
7. Client-forged timestamp (`createdAt: "2020-01-01T00:00:00Z"`) on chama creation -> `PERMISSION_DENIED`.
8. Oversized 1.5KB junk document ID in `/inviteCodes/{badId}` -> `PERMISSION_DENIED`.
9. Collection-wide `list` on `/inviteCodes` to enumerate all chama invite codes -> `PERMISSION_DENIED`.
10. Updating a `DISBURSED` merry-go-round entry back to `QUEUED` -> `PERMISSION_DENIED`.
11. Updating a `contribution` with negative `amount: -5000` -> `PERMISSION_DENIED`.
12. Value poisoning on loan repayment (`amountRepaid: "lots"`) -> `PERMISSION_DENIED`.

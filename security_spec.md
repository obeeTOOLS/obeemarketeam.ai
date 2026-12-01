# Security Specification & Payload-First TDD — Marketeam AI Firestore

## 1. Data Invariants
1. **Single-Owner Workspace Isolation:** Every workspace root (`/workspaces/{userId}`) and all child collections (`/brands/{brandId}`, `/queue/{itemId}`, `/campaigns/{campaignId}`, `/calendars/{brandId}`) are strictly private to the verified owner (`request.auth.uid == userId && request.auth.token.email_verified == true`).
2. **Master Gate Existence:** No child document (`brands`, `queue`, `campaigns`, `calendars`) can be created, updated, or deleted unless the parent workspace `/workspaces/{userId}` exists (`exists(...) || existsAfter(...)`).
3. **Identity & Temporal Immutability:** `ownerId` and `createdAt` are immutable after document creation. `createdAt == request.time` on create; `updatedAt == request.time` on both create and update.
4. **Strict Key Allowlists & Size Bounds:** Every collection rejects unknown ("shadow") fields via `keys().hasOnly(...)` on create and `affectedKeys().hasOnly(...)` on update. Every string and array field is bounded by explicit `.size()` checks matching `firebase-blueprint.json`.
5. **Zero Client-Delegated List Queries:** Every `allow list` rule evaluates `resource.data.ownerId == request.auth.uid` directly without calling `get()` or `exists()`.

## 2. "Dirty Dozen" Adversarial Payloads (Must All Return PERMISSION_DENIED)
1. **Cross-Tenant Read:** User B attempts `get` on `/workspaces/userA/queue/q_1`.
2. **Cross-Tenant List Scraping:** User B attempts `list` on `/workspaces/userA/brands`.
3. **Unverified Email Write:** Authenticated user with `email_verified: false` attempts `create` on `/workspaces/{uid}`.
4. **Identity Spoofing on Create:** User A creates `/workspaces/userA/queue/q_1` with `ownerId: "userB"`.
5. **Shadow / Ghost Field Injection:** User A creates a Brand Brain with extra field `isAdmin: true`.
6. **Shadow Field on Update:** User A updates a Queue item adding undeclared field `secretRole: "owner"`.
7. **Immutable Owner Tampering:** User A updates `/workspaces/userA/brands/b_1` attempting to change `ownerId`.
8. **Immutable Timestamp Backdating:** User A creates a Queue item with client-supplied `createdAt: Timestamp.fromMillis(0)` instead of `serverTimestamp()`.
9. **Path ID Poisoning:** User A creates `/workspaces/userA/queue/invalid..id!with$chars` or a 200-char ID.
10. **Denial-of-Wallet Oversized String:** User A writes a Queue item with `body` length `> 40000` characters or `title` length `> 300`.
11. **Invalid Enum / Value Poisoning:** User A updates a Queue item with `status: "HackedStatus"` or `revisionCount: "not-a-number"`.
12. **Orphaned Subcollection Write:** User A attempts to create `/workspaces/userA/brands/b_1` when `/workspaces/userA` does not exist.

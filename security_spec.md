# Security Specification & Payload-First TDD — Marketeam AI Firestore (Shared Workspace RBAC)

## 1. Data Invariants
1. **Verified Identity Gate:** Every read and write operation requires a Firebase-authenticated user with `request.auth.token.email_verified == true`.
2. **Tiered Shared Workspace RBAC (Owner / Editor / Viewer):**
   - **Owner (`request.auth.uid == userId`):** Full control over `/workspaces/{userId}` (including `webhookProfiles`, `webhookLogs`, `driveFolderId`, `workspaceName`), all child collections (`brands`, `queue`, `campaigns`, `calendars`, `performanceReports`), and team access management (`/workspaceMemberships` & `/workspaces/{userId}/members`).
   - **Active Editor (`exists(/workspaces/{userId}/members/{uid})` with `role == 'editor'`):** Can read the entire shared workspace and create/update `queue`, `campaigns`, `calendars`, `performanceReports`, and update `brands` (non-destructive). CANNOT delete `brands` or `campaigns`, CANNOT edit `webhookProfiles` / `driveFolderId`, and CANNOT invite or remove members.
   - **Active Viewer (`exists(/workspaces/{userId}/members/{uid})` with `role == 'viewer'`):** Strict read-only access across the shared workspace (including `performanceReports` for client reporting). Zero writes allowed.
3. **Instant Synchronous Revocation (Master Gate):** Membership is enforced directly against `/workspaces/{userId}/members/{request.auth.uid}`. Deleting that member document immediately revokes all access to the root workspace and every subcollection.
4. **Anti-Self-Assignment & Atomicity (`existsAfter` / `getAfter`):** An invited user can ONLY create `/workspaces/{userId}/members/{request.auth.uid}` if a trusted `/workspaceMemberships/{membershipId}` invite exists created by `userId`, matching `request.auth.token.email.lower()` or high-entropy invite token `inv_[a-zA-Z0-9]{20,64}`, with `status == 'pending'`, and atomically updated to `status == 'active'` with matching `role` and `memberUid == request.auth.uid`.
5. **PII Isolation:** `/workspaceMemberships` and `/workspaces/{userId}/members` contain emails and are strictly readable ONLY by the Workspace Owner or the specific invited/active member themselves (never blanket `isSignedIn()` reads).
6. **Strict Schema Validation & Immutability:** Every write validates all required & allowed keys (`keys().hasAll` + `keys().hasOnly`), explicit `.size()` bounds on every string and array (including `instagramUserTags <= 20`, `instagramCollaborators <= 3`, `scheduledTime <= 10`, `autoPublishEnabled is bool`, `autoPublishError <= 300`, `mediaType in ['image', 'video', 'carousel']`, `videoUrl <= 1000`, `videoDurationSec <= 3600`, `leadCtaKeyword <= 80`, `publishTargets <= 4`, and `tiktokCaption <= 4000` on `queue`), regex ID checks (`^[a-zA-Z0-9_\-]+$`), immutable `ownerId`/`createdAt`, and server timestamps (`request.time`).

## 2. "Dirty Dozen" Adversarial Payloads (Must All Return PERMISSION_DENIED)
1. **Cross-Tenant Read:** Uninvited User C attempts `get` or `list` on `/workspaces/userA/queue` or `/workspaces/userA/performanceReports`.
2. **Self-Assigned Role Escalation:** Uninvited User C attempts `create` on `/workspaces/userA/members/userC` with `role: "editor"`.
3. **Viewer-to-Editor Role Forgery on Accept:** User B invited as `role: "viewer"` attempts to create `/workspaces/userA/members/userB` with `role: "editor"`.
4. **Viewer Write Attempt:** Active Viewer attempts `update` on `/workspaces/userA/queue/q_1` or `create` on `/workspaces/userA/performanceReports/rep_1`.
5. **Editor Destructive Brand Delete:** Active Editor attempts `delete` on `/workspaces/userA/brands/b_1`.
6. **Editor Webhook Tampering:** Active Editor attempts `update` on `/workspaces/userA` to modify `webhookProfiles`.
7. **Editor Unauthorized Team Invite:** Active Editor attempts `create` on `/workspaceMemberships/inv_1` for `workspaceId: "userA"`.
8. **Email Spoofing / Unverified Token:** Authenticated user with `email_verified: false` (and non-Google provider) attempts to accept an invite or read workspace data.
9. **PII Scraping on Memberships:** User C attempts `list` on `/workspaceMemberships` or `get` on User B's membership invite.
10. **Shadow / Ghost Field Injection:** Owner or Editor updates a Queue item or Performance Report adding undeclared field `isAdmin: true`.
11. **Path ID Poisoning & Oversized Payload:** User writes a Queue item or Performance Report with `id: "../hack"` or oversized text field.
12. **Revoked Member Access:** Former Editor whose `/workspaces/userA/members/userB` doc was deleted attempts to read or update `/workspaces/userA/queue/q_1` or `/workspaces/userA/performanceReports/rep_1`.

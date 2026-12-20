# Security Specification — Consultor Inverso AI

## 1. Data Invariants
1. **Owner-Only Profile & PII Isolation**: `/users/{userId}` contains PII (`email`) and may only be read by its owner (`request.auth.uid == userId`) or a verified admin (`worksduvi@gmail.com` with `email_verified == true`).
2. **Subscription Integrity**: Users creating their profile MUST initialize `subscriptionTier == 'free'` and `isPro == false`. Client SDK updates MUST NOT modify `subscriptionTier` or `isPro` (only admin or verified server webhooks may update subscription status).
3. **Session & Message Ownership**: Every session under `/users/{userId}/sessions/{sessionId}` and every message under `.../messages/{messageId}` must have `ownerId == request.auth.uid == userId`, and the parent document must exist.
4. **Terminal State Lock on Sessions**: Once a session reaches `status == 'completed'`, it cannot revert to `'active'` via client update (only metadata like `title` or `latestMermaid` remains editable by owner/admin; completed messages cannot be overwritten).
5. **Custom Agent Isolation**: Custom agents under `/users/{userId}/customAgents/{agentId}` are strictly owned and writable only by `userId`.
6. **Content Reports Write-Only for Users**: `/contentReports/{reportId}` allows verified signed-in users to create moderation reports (`status == 'pending'`, `reporterId == request.auth.uid`). Only verified admins can read, list, update, or delete reports.
7. **Strict Timestamps & ID Hardening**: All document IDs match `^[a-zA-Z0-9_\-]+$` (`<= 128` chars), and all `createdAt` / `updatedAt` fields must equal `request.time`.

## 2. The "Dirty Dozen" Attack Payloads (Must All Be Denied)
1. **Self-Upgrade on Create**: Create `/users/u1` with `{ subscriptionTier: "pro", isPro: true }`.
2. **Self-Upgrade on Update**: Update `/users/u1` changing `subscriptionTier` from `"free"` to `"business"`.
3. **Ghost Shadow Field**: Create `/users/u1` with extra unexpected key `{ isAdmin: true }`.
4. **Cross-User PII Read**: Authenticated user `u2` calls `get(/users/u1)`.
5. **Unverified Admin Email Spoof**: User with `email: "worksduvi@gmail.com"` and `email_verified: false` attempts admin read on `/contentReports`.
6. **Blanket Session List**: User `u2` queries `/users/u1/sessions`.
7. **ID Poisoning**: Create session with ID containing 200 characters or `$invalid`.
8. **Timestamp Forgery**: Create session with client timestamp `"2020-01-01T00:00:00Z"` instead of `request.time`.
9. **Owner Spoofing in Message**: User `u1` creates message under `/users/u1/sessions/s1/messages/m1` with `ownerId: "u2"`.
10. **Payload Bomb**: Create message with `content` string length `50000` (> `40000`).
11. **Report Tampering**: Regular user `u1` creates report with `status: "reviewed"` or attempts to list `/contentReports`.
12. **Terminal Session Reopen**: Owner updates completed session from `status: "completed"` back to `status: "active"`.

## 3. Rules Verification Checklist
- Default-deny catch-all at top of ruleset.
- `isValidId()` on single-document operations (`get`, `create`, `update`, `delete`).
- `email_verified == true` enforced on all write operations and admin checks.
- No `incoming()` or `request.resource` in `read` or `delete`.
- `isValid[Entity](incoming())` wraps every `create` and `update`.
- Every string validated with `.size()` bound.

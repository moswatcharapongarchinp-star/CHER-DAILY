# Security Specification — LittleSteps Multi-Caregiver Firestore Rules

## Data Invariants
1. Every user document `/users/{userId}` can ONLY be read or written by `request.auth.uid == userId`.
2. Invite documents `/invites/{inviteCode}` allow single-document `get` by verified signed-in users (`allow list: if false` prevents scraping invite codes) and can only be created/deleted by the `ownerUid == request.auth.uid`.
3. Every `/families/{familyId}` subcollection (`children`, `logs`, `appointments`, `checklist`, `vaccines`, `milestones`, `settings`) requires active membership verified via `exists(/databases/$(database)/documents/families/$(familyId)/members/$(request.auth.uid))`.
4. A new member can only join `/families/{familyId}/members/{memberUid}` if `memberUid == request.auth.uid` AND either they are the family `ownerUid` (setting `accessLevel == 'Owner'`) OR they supply a valid `inviteCode` matching `invites/{inviteCode}.familyId == familyId` (setting `accessLevel` to `'Helper'` or `'Full Access'`, never `'Owner'`).
5. Activity logs enforce `createdByUid == request.auth.uid` on `create` and preserve `createdByUid` immutably on `update`.
6. All string lengths, ID patterns (`^[a-zA-Z0-9_\-]+$`), timestamps (`request.time`), and `email_verified == true` are enforced.

# Progress

## Status
- **Auth (backend, Phase 1):** register with 18+, email confirmation, login, logout, rotating refresh, password reset, Google sign-in (off until `GOOGLE_CLIENT_ID` is set), authenticator-app MFA with 10 one-time recovery codes (required for staff), super admin MFA reset (`POST /api/admin/users/:id/mfa/reset`), rate limits. Emails print to the console until an email provider is chosen. First super admin: `npm run user:grant-role -- <email> super_admin`.
- Base project: shared backend and client code, split Prisma schema, one initial migration. Next: the account module.

## Decisions
- Login requires a confirmed email.
- Google sign-in links to an existing account with the same email. If that account was never confirmed, its password is removed and its sessions end (someone else may have registered the email).
- A super admin cannot reset their own MFA; they use a recovery code or another super admin.
- Before launch, the MFA columns were folded into the first migration (no data existed).

## Waiting on the founder
- Navy hex code and SVG logo (the theme uses a placeholder navy)
- Confirm the separate Express backend
- Should prices be shown with GST included?
- How consent works for institution students under 18

## Schema questions
- Categories have two levels; Blueprint 1 describes four above the resource.
- `rights_status` and `resource_format` have fewer values than the blueprint lists.
- No tables yet for learning goals, consent records, quality labels or prerequisites. Add each with its feature.

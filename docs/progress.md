# Progress

## Status

- **Auth (backend, Phase 1):** register with 18+, email confirmation, login, logout, rotating refresh, password reset, Google sign-in (off until `GOOGLE_CLIENT_ID` is set), authenticator-app MFA with 10 one-time recovery codes (required for staff), super admin MFA reset (`POST /api/admin/users/:id/mfa/reset`), rate limits. Emails print to the console until an email provider is chosen. First super admin: `npm run user:grant-role -- <email> super_admin`.
- **Client (Phase 1):** landing page, sign up, log in (Google button appears once `NEXT_PUBLIC_GOOGLE_CLIENT_ID` is set), email confirmation, password reset, account page with two-step setup and recovery codes. The browser renews an expired session by itself.
- **Categories (backend):** public `GET /api/categories`. Admin editing is not built yet.
- Base project: shared backend and client code, split Prisma schema, one initial migration. Next: the account module.

## Decisions

- Login requires a confirmed email.
- Passwords: 10 to 128 characters, not a common word, pattern or repeat, not the person's name or email. No forced symbols or capitals: they lead to "Password@123". Rules live in `passwordRules.ts` in both packages.
- Google sign-in links to an existing account with the same email. If that account was never confirmed, its password is removed and its sessions end (someone else may have registered the email).
- MFA is optional for learners, who can turn it off with an app or recovery code (`POST /api/auth/mfa/disable`). Staff (editor, reviewer, admin, super admin) need it for admin tools and cannot turn it off.
- A super admin cannot reset their own MFA; they use a recovery code or another super admin.
- Before launch, the MFA columns were folded into the first migration (no data existed).

## Before launch

- The landing page describes saving and collections, which are not built yet.
- Sign-up asks people to accept terms and a privacy policy that still have to be written and linked.
- Client deploys to Vercel with root directory `client` and `API_URL` set to the public backend address (no `/api` at the end). The backend needs its own host, with `CLIENT_URL` set to the Vercel address and an email provider: it refuses to start in production without one.
- Two proxies (Vercel, then the backend's host) will sit in front of the API. Check `trust proxy` in `backend/src/app.ts` then: IP rate limits rely on it.

## Waiting on the founder

- SVG logo (a drawn compass stands in)
- Confirm the separate Express backend
- Should prices be shown with GST included?
- How consent works for institution students under 18

## Schema questions

- Categories have two levels; Blueprint 1 describes four above the resource.
- `rights_status` and `resource_format` have fewer values than the blueprint lists.
- No tables yet for learning goals, consent records, quality labels or prerequisites. Add each with its feature.

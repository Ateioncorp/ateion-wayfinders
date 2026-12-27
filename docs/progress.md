# Progress

## Status

- **Auth (backend, Phase 1):** register with 18+, email confirmation, login, logout, rotating refresh, password reset, Google sign-in (off until `GOOGLE_CLIENT_ID` is set), authenticator-app MFA with 10 one-time recovery codes (required for staff), super admin MFA reset (`POST /api/admin/users/:id/mfa/reset`), rate limits. Emails print to the console until an email provider is chosen. First super admin: `npm run user:grant-role -- <email> super_admin`.
- **Client (Phase 1):** landing page, sign up, log in (Google button appears once `NEXT_PUBLIC_GOOGLE_CLIENT_ID` is set), email confirmation, password reset, account page with two-step setup and recovery codes. The browser renews an expired session by itself.
- **Library content (Phase 1):** Explore with search (typos, synonyms), filters and topic requests; resource pages; home page at `/home`; saves, collections and recently viewed.
- **Admin (`/admin`, Phase 1 + Phase 2):** resources with rights check, publish, archive and Handpicked; CSV import with preview (300 rows); categories; reports (takedown, broken link, topic request). Phase 2 adds editorial workflow transitions, quality labels, bulk edit, resource links, curated collections, pathways, plans editor, entitlements, waitlist admin, beta cohorts/feedback/surveys, aggregate analytics and link health.
- **Content and access (Phase 2):** editorial workflow with server-enforced transitions, rights/licence checks, quality labels, bulk edit; curated collections and public `/collections`; pathways with progress at `/pathways`; progress, notes, history and goals in the library; random discovery; interdisciplinary links on resource pages; branded emails; plans editor and server-side entitlements at `/premium` (no payments yet); waitlist admin, beta cohorts, feedback and surveys at `/beta`; link-health checker and jobs; aggregate analytics with zero-result search log; permission matrix tests.
- **Premium (Phase 1 + Phase 2):** plans, locked preview, server-side entitlement checks, and a waitlist that charges nothing and can be left from the account, the page or the email link. Premium content never reaches the browser without an active entitlement. Payments wait for Phase 4.
- **Account (Phase 1):** change name, download data, delete account. Draft `/terms` and `/privacy`.
- **Landing look:** the opening story follows a learner at a study desk (`components/illustrations/StudyScene.tsx`) through one evening: question, tab storm, clear path, Wayfinders, their shelf. The same scene sits beside the sign-in forms. It replaced the hiking scene and archway.
- Phase 1 is built. Not done: adding real resources and checking the pages on a phone and a laptop.
- Phase 2 is built. See `docs/phase-2-progress.md` for the feature breakdown, API summary and verification results. Next: Phase 3 (institutions) only when approved; not started.

## Decisions

- School students join only through their school; individual sign-up stays 18+. Plan: `docs/school-access.md`.
- Login requires a confirmed email.
- Passwords: 10 to 128 characters, not a common word, pattern or repeat, not the person's name or email. No forced symbols or capitals: they lead to "Password@123". Rules live in `passwordRules.ts` in both packages.
- Google sign-in links to an existing account with the same email. If that account was never confirmed, its password is removed and its sessions end (someone else may have registered the email).
- MFA is optional for learners, who can turn it off with an app or recovery code (`POST /api/auth/mfa/disable`). Staff (editor, reviewer, admin, super admin) need it for admin tools and cannot turn it off.
- A super admin cannot reset their own MFA; they use a recovery code or another super admin.
- Before launch, the MFA columns were folded into the first migration (no data existed).

- No integration tests for features; unit tests only.
- Publishing needs cleared rights, a summary and a main category; Premium also needs a licence that allows commercial use. Changing the link, licence, tier or access takes a resource offline until its rights are checked again.
- Every database connection is set to UTC (`lib/prisma.ts`), because the Prisma adapter sends dates without a time zone.
- Duration and prerequisites live in the resource's details JSON; "Handpicked" is a curated collection with that slug.
- Editorial workflow transitions are enforced by the server: draft → in_review (edit), draft → archived (publish); in_review → rights_check (review), in_review → draft (review), in_review → archived (publish); rights_check → approved (review), rights_check → draft (review), rights_check → archived (publish); approved → published (publish), approved → archived (publish); published → archived (publish); archived is final. Editors get edit, quality, collection and pathway permissions; admins add waitlist, beta and analytics; only super admins manage plans and entitlements.
- Premium/beta access is an entitlement state, not a platform role. Every entitlement and beta check runs on the server; the client only decides what to show.
- Beta access ends cleanly through `accessEndsAt` and the entitlement expiry job; link health runs through the link-health job.

## Before launch

- Run `npm run db:seed` on each database: it adds plans, licences and synonyms, and can be run again safely.
- Apply the Phase 2 migration with `npm run db:deploy` before deploying the Phase 2 backend.
- Run `npm run jobs:cleanup` once a day. The privacy policy promises what it deletes.
- Run `npm run jobs:entitlement-expiry` and `npm run jobs:link-health` on a schedule (daily is enough) so expired access stops and broken links are flagged.
- A lawyer reviews `/terms` and `/privacy`; fill in the parts in [brackets].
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
- Quality labels, curated collections, pathways, plans, entitlements, waitlist admin, beta cohorts/feedback/surveys, analytics and link-health tables were added with their Phase 2 features. Learning goals were added in Phase 2. Still no institution, consent-record or payment tables (Phases 3 and 4).

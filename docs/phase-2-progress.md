# Phase 2 — Content and Access: Progress Report

**Status:** 100% of Phase 2 scope implemented and verified (backend + client), on branch `Phase-2/core-platform`.
**Not started:** Phase 3 (institutions), Phase 4 (payments), Phase 5 (hardening/launch).

## Phase 2 Completion Summary

| Requirement | Status |
| --- | --- |
| Editorial workflow (server-enforced transitions) | Done |
| Rights and licence checks | Done |
| Quality labels (+) | Done |
| Bulk edit (+) | Done |
| Curated collections | Done |
| Pathways with progress | Done |
| Progress, notes, history, goals | Done |
| Entitlements with server-side locking | Done |
| Plans editor | Done |
| Waitlist admin | Done |
| Beta cohorts | Done |
| Beta feedback and surveys (+) | Done |
| Link-health checker | Done |
| Interdisciplinary links | Done |
| Random discovery | Done |
| Branded emails | Done |
| Permission matrix tests | Done |
| Aggregate analytics | Done |
| Zero-result search log | Done |

**Done when met:** Premium is locked on the server (locked preview returned without an active entitlement), expired beta access ends through `accessEndsAt` and the expiry job, and the permission matrix tests cover allowed and refused cases for every role.

## Backend Changes

- `backend/src/modules/resources/`: workflow transition endpoint with an enforced transition map, quality label assignment, bulk edit (difficulty, language, format, tags, quality labels), resource link CRUD (`related` / `interdisciplinary`, with `whyText` required for interdisciplinary), random published resource, interdisciplinary links on the public resource detail.
- `backend/src/modules/quality/`: admin CRUD for quality labels.
- `backend/src/modules/collections/`: public collections list/detail and admin CRUD with ordered items.
- `backend/src/modules/pathways/`: public list/detail, admin CRUD with stages and items, start/progress/mine endpoints, completion rules for required vs optional items.
- `backend/src/modules/library/`: progress, notes, history and goals services, validators, routes and tests.
- `backend/src/modules/plans/`: admin plans list/create/update (update cannot change `code`).
- `backend/src/modules/entitlements/`: `/entitlements/me` (premium flag + active entitlements), admin list/grant/revoke, expiry service and `jobs:entitlement-expiry` script.
- `backend/src/modules/users/` and `/admin/users`: super admin only (`user:manage`). Search users, give or remove staff roles, suspend or reactivate accounts, reset two-step verification. Nobody can change their own roles or status. Each change is audited; suspending signs the person out. Roles can still be given by `npm run admin:grant` for the first super admin.
- `backend/src/modules/waitlist/`: admin list/search/filter, invite with branded email, delete; invitation marks `invitedAt`.
- `backend/src/modules/beta/`: public status/feedback/surveys/responses; admin cohorts, members, feedback list, surveys CRUD and aggregate survey results.
- `backend/src/modules/links/`: link-health checker job/script and admin `/admin/link-health` paged list with status filter.
- `backend/src/modules/analytics/`: `/admin/analytics?days=` aggregate overview and `/admin/analytics/zero-results` paged list.
- `backend/src/lib/emailTemplates.ts`: branded email templates used by auth and waitlist emails.
- `backend/src/config/permissions.ts`: added `quality:manage`, `collection:manage`, `pathway:manage`, `plan:manage`, `waitlist:manage`, `beta:manage`, `analytics:view`; permission matrix tests extended.
- `backend/src/routes.ts`: mounts all public and admin Phase 2 routes.
- Jobs/scripts added: `jobs:entitlement-expiry`, `jobs:link-health` in `backend/package.json`.

## Frontend Changes

- Public features:
  - `features/collections/` + app routes `/collections`, `/collections/[slug]`.
  - `features/pathways/` + app routes `/pathways`, `/pathways/[slug]`.
  - `features/beta/` + app route `/beta`.
- Learning:
  - `EntitlementNotice` shown on Premium, Library and Account pages; server still enforces access.
  - Progress, Notes, History and Goals tabs in the library; `GoalsPanel`, `ProgressPanels`, `ResourceProgress`.
  - `RandomButton` for random discovery; resource page shows interdisciplinary links.
- Admin:
  - New pages/components and thin app routes: Plans, Entitlements, Waitlist, Beta (cohorts/members/feedback/surveys/results), Analytics (overview + zero-results pager), Link health, Quality labels, Collections, Pathways.
  - `ResourceEditor` extended with workflow transitions (filtered by permission), quality label assignment and resource links panel.
  - `ResourceList` extended with row selection, select-all-on-page and bulk edit for users with `resource:edit`.
  - `AdminShell` navigation shows sections only when the permission is present.
- Landing fix: `StorySection` no longer shows sequence numbers (`01`, `02`); `/` returns 200 and prerenders in the production build.

## Database Changes

- New migration: `backend/prisma/migrations/20261225000000_phase2_content_access/`.
- Schema models/enums added for quality labels, curated collections, pathways/stages/items/enrollments/progress, resource links, goals, plans, entitlements, beta cohorts/members/feedback/surveys/responses, analytics zero-result searches, and link-health fields on resources.
- `prisma generate` and `npm run build` succeed.
- **Not yet applied to a live database:** run `npm run db:deploy` (and `npm run db:seed` if needed) in the deployment environment. No existing applied migration was rewritten.

## API Endpoint Summary (Phase 2)

**Public / learner**
- `GET /api/collections`, `GET /api/collections/:slug`
- `GET /api/pathways`, `GET /api/pathways/:slug`, `GET /api/pathways/mine`, `GET /api/pathways/:slug/progress`, `POST /api/pathways/:slug/start`
- `GET /api/entitlements/me`
- `GET /api/beta/status`, `POST /api/beta/feedback`, `GET /api/beta/surveys`, `POST /api/beta/surveys/:id/responses`
- `GET /api/resources/random`, `GET /api/resources/by-slug/:slug` (includes interdisciplinary links), `GET /api/resources/by-slug/:slug/access` (entitlement-checked external link)
- `PUT /api/library/progress/:resourceId`, `GET /api/library/progress`, `GET /api/library/notes`, `GET /api/library/history`, `GET/POST/PATCH/DELETE /api/library/goals`
- Search logs page-1 zero-result queries.

**Admin**
- `PATCH /api/admin/resources/bulk`, `POST /api/admin/resources/:id/transition`, `PUT /api/admin/resources/:id/quality-labels`
- `GET/POST/DELETE /api/admin/resources/:id/links`
- `GET/POST/PATCH/DELETE /api/admin/quality-labels`
- `GET/POST/GET :id/PATCH :id/DELETE :id/PUT :id/items` under `/api/admin/collections`
- `GET/POST/GET :id/PATCH :id/DELETE :id/PUT :id/stages/PATCH :id/status` under `/api/admin/pathways`
- `GET/POST/PATCH /api/admin/plans`
- `GET/POST /api/admin/entitlements`, `POST /api/admin/entitlements/:id/revoke`
- `GET/POST /api/admin/waitlist`, `POST /api/admin/waitlist/:id/invite`, `DELETE /api/admin/waitlist/:id`
- `/api/admin/beta/cohorts` (+members, PATCH/DELETE), `/api/admin/beta/feedback`, `/api/admin/beta/surveys` (CRUD) and `/api/admin/beta/surveys/:id/results`
- `GET /api/admin/analytics?days=`, `GET /api/admin/analytics/zero-results`
- `GET /api/admin/link-health?status=&page=&pageSize=`

## Security Verification

- Premium resources return only the locked preview unless an active entitlement is present server-side; every access request is checked on the server.
- Non-commercial licences cannot be Premium; publishing requires cleared rights, summary and primary category; edits to link/licence/tier/access reset rights and move a live resource to draft; non-cleared takedown archives a live resource.
- Admin routes enforce `authenticate` at the router and per-route `authorize` permissions.
- Permission matrix tests cover allowed and refused cases for guest, learner, premium, beta, editor, reviewer, admin and super admin; new permissions added and tested.
- Beta and entitlement expiry are time-bounded; survey results and analytics are aggregate only; analytics never exposes individual searches or users.
- Passwords, access codes and tokens stay hashed and are not logged; browser tokens remain in httpOnly cookies.
- No real student data, secrets or env values are in code, tests or docs.
- Account deletion also clears learning goals, beta feedback and survey answers, and revokes active entitlements. The data export includes them. Both are covered by `account.service.test.ts`.
- The link checker and the resource link validator refuse private, loopback and cloud-metadata addresses (`utils/publicHost.ts`); names are also checked after DNS lookup. Links are checked five at a time.
- No Phase 3 institution isolation or Phase 4 payments were introduced.

## Testing Results

**Backend** (`backend/`)
- `npm run type-check` — passed
- `npm run lint` — passed
- `npm run test` — 39 test files passed, 2 skipped; 316 tests passed, 30 skipped (346 total)
- `npm run build` — passed (`prisma generate` + `tsc` build)

**Client** (`client/`)
- `npm run type-check` — passed
- `npm run lint` — passed
- `npm run test` — 24 test files passed; 121 tests passed
- `npm run build` — passed; 31 routes generated, including `/`, `/collections`, `/pathways`, `/beta` and all new admin routes

**New client tests added:** collections list/detail, pathways list/detail/progress and sign-in gate, beta gating/feedback/surveys, entitlement notice, admin shell permission visibility, resource list bulk edit, resource editor workflow/quality/links.

**Pre-existing skipped:** the 2 skipped backend test files / 30 skipped tests were already skipped before this work. No tests failed.

## Architecture Preservation

- Kept `backend/src/modules/<feature>/`, thin `client/src/app` pages, and `client/src/features/<feature>/`.
- No files renamed or moved; no root `package.json`; no new frameworks or ORM; TanStack Query, Zustand, Next.js and shadcn/ui kept.
- Added only the planned Phase 2 tables/migration; generated Prisma code and applied migrations untouched.
- No commits or pushes made.

## Remaining Work

- Apply the Phase 2 migration in deployment (`npm run db:deploy`) and schedule/run `jobs:entitlement-expiry` and `jobs:link-health`.
- Manually review the new public and admin pages on phone and laptop, and seed real resources (carried over from Phase 1).
- Confirm prices shown with GST; product/founder questions from `docs/progress.md` remain open.
- Phase 3 (institutions), Phase 4 (payments) and Phase 5 remain untouched.

## Updated Project Status

`docs/progress.md` now records Phase 2 as built and points to this report. The work is on branch `Phase-2/core-platform`; all automated checks pass.

## Explore and watch redesign
- Explore: search, one Filters button (all filters and the order in its panel), then the grid. Two shelves appear once the library has 13 or more resources.
- Watch page: opens at the resource's own address when its link is a YouTube video. Player, title, description and notes on one side; other videos on the other.
- Player: YouTube's embedded player in privacy mode with our controls below it. Its branding is not covered or cropped, because YouTube's terms forbid that.
- Thumbnails: the API builds YouTube's thumbnail address from the video ID per request; it is never stored. Premium videos get none, because the address contains the video ID. Items without a picture show a plain format tile.
- Dark blue is removed from the palette. `--night` is now deep green.

## Comments on videos
- Under each free video, signed-in people can comment (1000 characters, plain text) and reply. Replies go one level deep. Anyone can read.
- Owners delete their own comments. Others can report a comment: it lands in the admin Reports queue as type "Comment". Staff with `report:manage` can hide a comment (audited, row kept).
- Premium items have no comments. Posting is limited to 20 an hour and reporting to 10 an hour per person. Account deletion removes the person's comments.
- Needs migration `20261230000000_resource_comments` on Neon (not applied yet; SQL to be approved first).
- Open question: institution students may be under 18 once Phase 3 arrives. Decide whether they may post before any school rollout.

# ATEION Wayfinders

Curated learning-resource platform: discover, save and follow learning material that mostly lives on other sites. Free tier, Premium, and co-branded access for institutions.

## Stack
- `backend/`: Express 5, TypeScript (ESM), Prisma 7, PostgreSQL, Zod, Vitest + Supertest
- `client/`: Next.js 16 App Router, React 19, Tailwind 4, shadcn/ui, TanStack Query, Zustand, React Hook Form + Zod, Vitest + Testing Library
- Two separate npm packages. There is no root `package.json`.

## Where things go
- Backend feature: `backend/src/modules/<name>/`, mounted in `backend/src/routes.ts`
- Client feature: `client/src/features/<name>/`; `client/src/app/` holds thin pages only
- Shared UI: `client/src/components/{ui,shared,layout}`
- Database: `backend/prisma/schema/<domain>/`
- Find a feature by its folder name or route path. Do not scan the whole repo.

## Commands (run inside `backend/` or `client/`)
`npm run dev`, `type-check`, `lint`, `test`, `build`. Backend also has `db:generate`, `db:migrate`, `db:deploy`, `db:seed`.

## Rules that must hold
1. Permissions are enforced on the server. Hiding a button is not access control.
2. Premium content never reaches the browser without an active entitlement. Return the locked preview instead.
3. Every query on institution data filters by `institution_id`. Reports to institutions are aggregate only, with a minimum group size.
4. Passwords, access codes and tokens are stored hashed and never logged.
5. Tokens live in httpOnly cookies, never in localStorage.
6. YouTube API data lives only in `youtube_metadata_cache`, for at most 30 days. Never copy it into `resources`.
7. Individual sign-up is 18+ only. Collect the minimum personal data.
8. Nothing is published without a rights check. Non-commercial licences cannot be Premium.
9. No dark patterns: no fake queue positions, countdowns, invented prices or misleading buttons.
10. No real student data or secrets in code, tests or AI prompts.

## Working rules
- Reuse before creating: check `components/`, `utils/`, `lib/` and the existing features first.
- Every new service and validator ships with tests. Auth, permissions, entitlements, institution isolation, codes and payments also test the refused cases.
- Before calling work done, run `type-check`, `lint` and `test` in each package you changed, and report the real result.
- Check that a new dependency exists and is maintained before installing it.
- Keep pull requests under about 400 lines and state AI use in them. A person reviews every change to auth, permissions, entitlements, institution isolation, codes and payments.
- Build only what the current phase needs (`docs/phases.md`).

# Architecture

## Request flow
```
Browser → Next.js (/api/* rewrite) → Express → Prisma → PostgreSQL
```
The rewrite keeps cookies first-party. Server Components call Express directly.

Inside Express: `helmet → cors → json → cookies → verifyOrigin → route → validate → controller → service`, with `errorHandler` last.

## Backend
| Folder | Holds |
|---|---|
| `src/config` | Checked environment variables, permission matrix |
| `src/middlewares` | authenticate, authorize, validate, rateLimit, verifyOrigin, error and 404 handlers |
| `src/utils` | Small pure helpers |
| `src/lib` | Prisma client, tokens, audit log, later mail and payment clients |
| `src/modules` | One folder per feature |
| `src/jobs` | Scheduled work |
| `prisma/schema` | One folder per domain |

## Client
| Folder | Holds |
|---|---|
| `src/app` | Routes, layouts, thin pages |
| `src/features` | One folder per feature: api, keys, hooks, components, schemas, types |
| `src/components` | `ui` (shadcn), `shared`, `layout` |
| `src/lib`, `providers`, `stores` | API client, app providers, Zustand stores |

## Auth
- Two httpOnly cookies: an access token (15 minutes) and a rotating refresh token.
- The access token only identifies a row in `auth_sessions`. User status and roles are read from the database on each request, so logout, suspension and role changes apply at once.
- Only a hash of the refresh token is stored.
- `verifyOrigin` and SameSite cookies protect against CSRF.
- Sign-up, login and refresh endpoints are Phase 1 work.

## Decisions
| Decision | Reason |
|---|---|
| Separate Express API instead of one Next.js app | Same module structure as `avatar-learning`. Differs from the written plan, so the founder should be told |
| TanStack Query + Zustand, no Redux | Nearly all state is server data |
| Zod on both sides | One validation library, and types come from the schemas |
| Rate limits in Postgres | Shared between servers, survive restarts, no Redis |
| Prisma 7 | Version 8 was still a release candidate (December 2026) |

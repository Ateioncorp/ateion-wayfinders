---
paths:
  - "backend/src/**/*.ts"
  - "backend/test/**/*.ts"
---
# Backend conventions
- Flow: route → `validate` → controller → service → Prisma. `authenticate` and `authorize` run before the controller.
- **Route:** paths and middlewares only. Put fixed paths before `/:slug`. Admin routes go in `admin.route.ts`; `authenticate` already runs for everything under `/api/admin`, so add `authorize("<permission>")`.
- **Controller:** reads `req`, calls one service method, calls `sendResponse`. No Prisma, no business rules, no `try/catch`: Express 5 forwards async errors to `errorHandler`.
- **Service:** all business rules and Prisma calls. Never receives `req` or `res`.
- **Validators:** Zod schemas with types from `z.infer`. Do not repeat those types by hand.
- Expected failures: `throw new ApiError(message, STATUS_CODES.X)` with a message that is safe for users.
- Responses are always `{ status, data, message }`.
- Use `select` so only needed fields leave the database. Never return a whole user row.
- Every list that can grow is paginated with `paginationQuery`, `toSkipTake` and `paginated`.
- Related writes share one `prisma.$transaction`. Admin actions also call `recordAudit` inside it.
- New permissions go in `config/permissions.ts` and its test.
- Sensitive public endpoints (login, codes, waitlist, forms) use `rateLimit`.
- Imports use `@/` and end in `.js`. Environment variables come from `config/env.ts`, never `process.env`.

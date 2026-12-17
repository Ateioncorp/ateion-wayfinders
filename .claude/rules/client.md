---
paths:
  - "client/src/**/*.{ts,tsx}"
---
# Client conventions
- Pages in `app/` stay thin: metadata, data prefetch, and one feature component. UI lives in `features/<name>/components`.
- Server Components by default. Add `"use client"` only for state, effects or event handlers, as low in the tree as possible.
- Where state goes:
  - server data → TanStack Query
  - filters, search text, page number → URL search params
  - forms → React Hook Form + Zod
  - UI state shared across pages → Zustand in `stores/`
  - everything else → `useState`
- Never copy server data into Zustand or `useState`. There is no Redux.
- All requests go through `lib/apiClient.ts`. Components never call `fetch`.
- Each feature has one `keys.ts`. Every query and invalidation uses it, and each query has exactly one hook.
- A feature may import from `components/`, `lib/` and `stores/`, not from inside another feature. Move shared pieces to `components/shared`.
- Colours come from theme tokens, never hex values. Gold is for fills and badges with dark text, never for text on white.
- Every data view handles loading, empty and error states.
- Target WCAG 2.2 AA: labels, keyboard use, visible focus, alt text. Respect reduced motion. Design for mobile first.

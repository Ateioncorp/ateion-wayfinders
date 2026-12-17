# Progress

## Status
Base project only: shared backend and client code, the split Prisma schema and the first migration. No feature modules yet. The migration was tested on a temporary local PostgreSQL, not yet on the project's own database. Next: Phase 1.

## Waiting on the founder
- Navy hex code and SVG logo (the theme uses a placeholder navy)
- Confirm the separate Express backend
- Should prices be shown with GST included?
- How consent works for institution students under 18

## Schema questions
- Categories have two levels; Blueprint 1 describes four above the resource.
- `rights_status` and `resource_format` have fewer values than the blueprint lists.
- No tables yet for learning goals, consent records, quality labels or prerequisites. Add each with its feature.

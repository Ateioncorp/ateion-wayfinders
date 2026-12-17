---
name: db-change
description: Change the database schema safely with Prisma. Use when adding or altering a table, column, enum, index or constraint.
---
# Database change

1. Find the domain folder in `backend/prisma/schema/`. Read only that domain.
2. Edit `enums.prisma` or `models.prisma` there. A new domain gets its own folder.
3. Run `npx prisma format` and `npx prisma validate`.
4. Create the migration without applying it: `npx prisma migrate dev --create-only --name <short_name>`.
5. Read the generated SQL. Check that it:
   - does not drop a CHECK, partial index, generated column or deferrable foreign key
   - does not lose data; split a risky change into add, backfill, then remove
   - indexes new foreign keys
6. Show the SQL to the user and get approval before applying it.
7. Apply with `npm run db:migrate`, then run `db:generate`, `type-check` and `test`.

Never run `migrate reset`, `db push` or a production migration unless the user asks for it.

---
paths:
  - "backend/prisma/**"
---
# Database conventions
- The schema is split by domain: `prisma/schema/<domain>/enums.prisma` and `models.prisma`. Never merge it into one file.
- Models are PascalCase singular and fields camelCase, mapped to snake_case with `@@map` and `@map`.
- Never edit a migration that has been applied. Add a new one.
- Prisma cannot express partial unique indexes, CHECK constraints or deferrable foreign keys. Write those in the migration SQL, and check that a generated migration does not drop them.
- Index every foreign key and every column used to filter or sort a growing table.
- Money is an integer in paise. Times are `timestamptz`.

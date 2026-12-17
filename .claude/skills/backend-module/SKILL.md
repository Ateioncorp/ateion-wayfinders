---
name: backend-module
description: Create a backend feature module (route, controller, service, validators, tests) or add endpoints to one. Use when adding or extending an API in backend/src/modules.
---
# Backend module

1. Check the feature's scope in `docs/phases.md` and its models in `prisma/schema/<domain>/`. If the schema must change, use the `db-change` skill first.
2. Look in `utils/`, `lib/` and `middlewares/` for helpers before writing new ones.
3. Create only the files you need in `src/modules/<name>/`:

| File | Content |
|---|---|
| `<name>.route.ts` | Public and learner routes |
| `admin.route.ts` | Admin routes, starting with `authorize(...)` |
| `<name>.controller.ts` | HTTP only |
| `<name>.service.ts` | Business rules and Prisma |
| `<name>.validators.ts` | Zod schemas and inferred types |
| `<name>.types.ts` | Response shapes that are not inferred |
| `<name>.service.test.ts`, `<name>.route.test.ts` | Tests |

4. Mount the routers in `src/routes.ts`.
5. Write the tests listed below, then run `type-check`, `lint` and `test`.

## Pattern
```ts
// tags.validators.ts
export const tagIdParams = z.object({ id: z.uuid() });
export const createTagBody = z.object({ name: z.string().trim().min(2).max(80) });
export type CreateTagBody = z.infer<typeof createTagBody>;

// tags.service.ts
const tagFields = { id: true, name: true, slug: true } as const;

export const tagService = {
  create: (body: CreateTagBody, actorUserId: string) =>
    prisma.$transaction(async (tx) => {
      const tag = await tx.tag.create({ data: { ...body, slug: slugify(body.name) }, select: tagFields });
      await recordAudit(tx, { actorUserId, action: "tag.create", entityType: "tag", entityId: tag.id });
      return tag;
    }),
};

// tags.controller.ts
export const createTag: RequestHandler<object, unknown, CreateTagBody> = async (req, res) => {
  const tag = await tagService.create(req.body, currentUser(req).id);
  sendResponse(res, true, tag, "Tag created", STATUS_CODES.CREATED);
};

// admin.route.ts
export const adminTagRoutes = Router();
adminTagRoutes.use(authorize("category:manage"));
adminTagRoutes.post("/", validate({ body: createTagBody }), createTag);
```
For updates, write the body schema without `.default()`, so fields that were not sent stay unchanged.

## Tests to include
- Service: the normal case and each business rule that refuses.
- Route: 400 for bad input, 401 signed out, 403 for the wrong role, and the success shape.
- Data owned by a user or institution: another user or institution gets 404.

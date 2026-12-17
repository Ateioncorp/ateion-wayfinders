---
name: client-feature
description: Create or extend a client feature (API calls, query hooks, components, page) in client/src/features. Use when building UI that shows or changes backend data.
---
# Client feature

1. Read the backend module's route and validators so paths and types match.
2. **Reuse check:** list `components/ui`, `components/shared` and `components/layout`. Extend what exists. Add missing shadcn parts with `npx shadcn@latest add <name>`.
3. Create only the files you need in `src/features/<name>/`:

| File | Content |
|---|---|
| `types.ts` | Response types |
| `api.ts` | One function per endpoint, using `apiClient` |
| `keys.ts` | Query keys |
| `schemas.ts` | Zod form schemas |
| `hooks/` | One hook per query or mutation |
| `components/` | Feature UI |

4. Add a thin page in `src/app/`. Prefetch public data on the server for speed and SEO.
5. Write tests, then run `type-check`, `lint` and `test`. Check the page at phone width.

## Pattern
```ts
// keys.ts
export const tagKeys = {
  all: ["tags"] as const,
  list: (filters: TagFilters) => [...tagKeys.all, "list", filters] as const,
};

// api.ts
export const fetchTags = (filters: TagFilters) =>
  apiClient.get<Paginated<Tag>>("/tags", { query: filters });

// hooks/useTags.ts
export const useTags = (filters: TagFilters) =>
  useQuery({ queryKey: tagKeys.list(filters), queryFn: () => fetchTags(filters) });

// hooks/useCreateTag.ts
export const useCreateTag = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createTag,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: tagKeys.all }),
  });
};
```

## Tests to include
Form schemas, hooks with logic, and components with loading, empty, error or locked states. Skip tests that only repeat markup.

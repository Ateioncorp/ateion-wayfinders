"use client";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { apiClient as api, ApiRequestError } from "@/lib/apiClient";
import Link from "next/link";
export type User = { displayName: string; roles: string[]; mfaEnabled: boolean };
export type Card = {
  id: string;
  title: string;
  format: string;
  difficulty: string;
  sourceName: string;
  language: string;
  tier: string;
  accessType: string;
};
export type Category = {
  id: string;
  name: string;
  slug: string;
  parentId: string | null;
  isLive: boolean;
};
type Library = {
  items: { resource: Card; isSaved: boolean; lastViewedAt: string | null }[];
  collections: { id: string; title: string; collectionItems: { resource: Card }[] }[];
  waitlist: { planId: string } | null;
};
export function useUser() {
  return useQuery({
    queryKey: ["me"],
    retry: false,
    staleTime: 60000,
    queryFn: async () => {
      try {
        return await api.get<User>("/auth/me");
      } catch (e) {
        if (!(e instanceof ApiRequestError && e.status === 401)) throw e;
        try {
          await api.post("/auth/refresh");
        } catch {
          return null;
        }
        return api.get<User>("/auth/me");
      }
    },
  });
}
export function useLibrary() {
  const { data: user } = useUser();
  return useQuery({
    queryKey: ["library"],
    enabled: !!user,
    queryFn: () => api.get<Library>("/library"),
  });
}
export function useData<T>(path: string) {
  return useQuery({ queryKey: [path], queryFn: () => api.get<T>(path), retry: false });
}
export function useAction() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async ({
      path,
      data,
      method = "post",
    }: {
      path: string;
      data?: unknown;
      method?: "post" | "patch" | "delete";
    }) => (method === "delete" ? api.delete(path) : api[method](path, data)),
    onSuccess: () => client.invalidateQueries(),
  });
}
export function Feedback({
  state,
  success = "Saved",
}: {
  state: { error: Error | null; isPending: boolean; isSuccess: boolean };
  success?: string;
}) {
  const e = state.error;
  return (
    <p role="status">
      {e instanceof ApiRequestError && e.fieldErrors.length
        ? e.fieldErrors.map((f) => f.field + " " + f.message).join(" · ")
        : e?.message || (state.isPending ? "Saving…" : state.isSuccess ? success : "")}
    </p>
  );
}
export function Cards({ items, empty = "Nothing here yet." }: { items?: Card[]; empty?: string }) {
  if (!items) return <p>Loading…</p>;
  return items.length ? (
    <div className="tiles">
      {items.map((c) => (
        <Link className="panel" key={c.id} href={"/resource?id=" + c.id}>
          <small>
            {c.tier === "premium" || c.accessType === "ateion_premium" ? "🔒 Premium · " : ""}
            {c.format} · {c.language}
          </small>
          <h3>{c.title}</h3>
          {c.sourceName} ↗
        </Link>
      ))}
    </div>
  ) : (
    <p>{empty}</p>
  );
}

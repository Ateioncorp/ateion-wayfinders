import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { useCurrentUser } from "@/lib/session";
import {
  addToCollection,
  clearHistory,
  createCollection,
  deleteCollection,
  fetchCollection,
  fetchCollections,
  fetchRecent,
  fetchSaved,
  fetchSavedIds,
  recordView,
  removeFromCollection,
  renameCollection,
  saveResource,
  unsaveResource,
} from "../api";
import { libraryKeys } from "../keys";

export const useSaved = (page: number) =>
  useQuery({ queryKey: libraryKeys.savedPage(page), queryFn: () => fetchSaved(page) });

export const useRecent = (page: number, pageSize = 24) => {
  const { user } = useCurrentUser();
  return useQuery({
    queryKey: libraryKeys.recentPage(page, pageSize),
    queryFn: () => fetchRecent(page, pageSize),
    enabled: user !== undefined,
  });
};

export const useSavedIds = () => {
  const { user } = useCurrentUser();
  return useQuery({
    queryKey: libraryKeys.savedIds(),
    queryFn: fetchSavedIds,
    enabled: user !== undefined,
    staleTime: 5 * 60_000,
  });
};

/** Changes the button at once, and changes it back if the server refuses. */
export const useToggleSaved = (id: string) => {
  const queryClient = useQueryClient();
  const queryKey = libraryKeys.savedIds();
  return useMutation({
    mutationFn: (save: boolean) => (save ? saveResource(id) : unsaveResource(id)),
    onMutate: async (save) => {
      await queryClient.cancelQueries({ queryKey });
      const before = queryClient.getQueryData<string[]>(queryKey);
      queryClient.setQueryData<string[]>(queryKey, (ids = []) =>
        save ? [id, ...ids] : ids.filter((one) => one !== id),
      );
      return { before };
    },
    onError: (_error, _save, context) => queryClient.setQueryData(queryKey, context?.before),
    onSettled: () => queryClient.invalidateQueries({ queryKey: libraryKeys.saved() }),
  });
};

/** Adds an opened resource to "Recently viewed". A failure is not worth a message. */
export const useRecordView = (id: string | undefined) => {
  const queryClient = useQueryClient();
  const { user } = useCurrentUser();
  const userId = user?.id;
  useEffect(() => {
    if (!id || !userId) return;
    recordView(id).then(
      () => queryClient.invalidateQueries({ queryKey: libraryKeys.recent() }),
      () => undefined,
    );
  }, [id, userId, queryClient]);
};

export const useClearHistory = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: clearHistory,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: libraryKeys.recent() }),
  });
};

export const useCollections = () => {
  const { user } = useCurrentUser();
  return useQuery({
    queryKey: libraryKeys.collections(),
    queryFn: fetchCollections,
    enabled: user !== undefined,
  });
};

export const useCollection = (id: string) =>
  useQuery({ queryKey: libraryKeys.collection(id), queryFn: () => fetchCollection(id) });

/** Every change to collections refreshes both the list and the open collection. */
const useCollectionChange = <T, R>(mutationFn: (input: T) => Promise<R>) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: libraryKeys.collections() }),
  });
};

export const useToggleInCollection = (resourceId: string) =>
  useCollectionChange(({ id, add }: { id: string; add: boolean }) =>
    add ? addToCollection(id, resourceId) : removeFromCollection(id, resourceId),
  );

/** With a resource, the new collection starts with it. */
export const useCreateCollection = (resourceId?: string) =>
  useCollectionChange(async (title: string) => {
    const collection = await createCollection({ title });
    if (resourceId) await addToCollection(collection.id, resourceId);
    return collection;
  });

export const useRenameCollection = (id: string) =>
  useCollectionChange((title: string) => renameCollection(id, title));

export const useDeleteCollection = (id: string) => useCollectionChange(() => deleteCollection(id));

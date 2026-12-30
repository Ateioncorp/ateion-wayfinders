import { useInfiniteQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useCurrentUser } from "@/lib/session";
import { deleteComment, fetchComments, postComment, reportComment } from "../api";
import { commentKeys } from "../keys";

/** Public. Ten threads at a time; the signed-in person's own comments come back marked. */
export const useComments = (slug: string) => {
  const { user } = useCurrentUser();
  return useInfiniteQuery({
    queryKey: [...commentKeys.list(slug), user?.id ?? "guest"],
    queryFn: ({ pageParam }) => fetchComments(slug, pageParam),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.page < last.totalPages ? last.page + 1 : undefined),
  });
};

export const usePostComment = (slug: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ body, parentId }: { body: string; parentId?: string }) =>
      postComment(slug, body, parentId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: commentKeys.list(slug) }),
  });
};

export const useDeleteComment = (slug: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteComment,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: commentKeys.list(slug) }),
  });
};

export const useReportComment = () =>
  useMutation({
    mutationFn: ({ id, reason }: { id: string; reason?: string }) => reportComment(id, reason),
  });

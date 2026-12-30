import { apiClient } from "@/lib/apiClient";
import type { Comment, CommentPage } from "./types";

const base = (slug: string) => `/comments/by-slug/${encodeURIComponent(slug)}`;

export const fetchComments = (slug: string, page: number) =>
  apiClient.get<CommentPage>(base(slug), { query: { page, pageSize: 10 } });
export const postComment = (slug: string, body: string, parentId?: string) =>
  apiClient.post<Comment>(base(slug), { body, parentId });
export const deleteComment = (id: string) => apiClient.delete<null>(`/comments/${id}`);
export const reportComment = (id: string, reason?: string) =>
  apiClient.post<null>(`/comments/${id}/report`, { reason });

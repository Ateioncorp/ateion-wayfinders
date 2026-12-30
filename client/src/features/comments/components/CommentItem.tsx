"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { FormError } from "@/components/shared/FormError";
import type { AuthUser } from "@/lib/session";
import { useDeleteComment, useReportComment } from "../hooks/useComments";
import { timeAgo } from "../timeAgo";
import type { Comment } from "../types";

const action = "text-sm font-semibold text-muted-foreground underline-offset-4 hover:underline";

interface CommentItemProps {
  comment: Comment;
  slug: string;
  user?: AuthUser;
  /** Shown on top-level comments and replies alike; replying to a reply stays in the same thread. */
  onReply?: () => void;
}

/** One comment with the actions its viewer is allowed: delete their own, report others', hide as staff. */
export function CommentItem({ comment, slug, user, onReply }: CommentItemProps) {
  const remove = useDeleteComment(slug);
  const report = useReportComment();
  const [confirming, setConfirming] = useState(false);
  const isStaff = user?.permissions.includes("report:manage") ?? false;

  return (
    <div>
      <p className="text-sm">
        <strong>{comment.authorName}</strong>{" "}
        <span className="text-muted-foreground">{timeAgo(comment.createdAt)}</span>
      </p>
      <p className="mt-1 break-words whitespace-pre-line">{comment.body}</p>
      <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1">
        {user && onReply && (
          <button type="button" className={action} onClick={onReply}>
            Reply
          </button>
        )}
        {user && comment.isMine && (
          <button type="button" className={action} onClick={() => setConfirming(true)}>
            Delete
          </button>
        )}
        {user && !comment.isMine && isStaff && (
          <button type="button" className={action} onClick={() => setConfirming(true)}>
            Hide
          </button>
        )}
        {user && !comment.isMine && !report.isSuccess && (
          <button
            type="button"
            className={action}
            disabled={report.isPending}
            onClick={() => report.mutate({ id: comment.id })}
          >
            Report
          </button>
        )}
        {report.isSuccess && (
          <span role="status" className="text-sm">
            Reported. Thank you.
          </span>
        )}
      </div>
      {confirming && (
        <div
          role="alertdialog"
          aria-label="Confirm"
          className="mt-2 flex flex-wrap items-center gap-3"
        >
          <p className="text-sm font-semibold">
            {comment.isMine ? "Delete this comment for good?" : "Hide this comment from everyone?"}
          </p>
          <Button
            size="sm"
            variant="destructive"
            disabled={remove.isPending}
            onClick={() => remove.mutate(comment.id)}
          >
            {comment.isMine ? "Delete" : "Hide"}
          </Button>
          <Button size="sm" variant="outline" onClick={() => setConfirming(false)}>
            Keep it
          </Button>
        </div>
      )}
      <FormError message={remove.error?.message ?? report.error?.message} />
    </div>
  );
}

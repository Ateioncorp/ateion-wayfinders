"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { loginPath } from "@/lib/nextPath";
import { useCurrentUser } from "@/lib/session";
import { useComments } from "../hooks/useComments";
import { CommentForm } from "./CommentForm";
import { CommentItem } from "./CommentItem";

/** Comments under a free resource. Anyone can read; posting needs an account. */
export function Comments({ slug }: { slug: string }) {
  const pathname = usePathname();
  const { user } = useCurrentUser();
  const comments = useComments(slug);
  const [replyingTo, setReplyingTo] = useState<string>();

  const pages = comments.data?.pages ?? [];
  const threads = pages.flatMap((page) => page.items);
  const total = pages[0]?.totalComments ?? 0;

  return (
    <section aria-labelledby="comments-heading" className="mt-6">
      <h2 id="comments-heading" className="mb-3 text-xl">
        {total === 1 ? "1 comment" : `${total} comments`}
      </h2>

      {user ? (
        <CommentForm slug={slug} label="Add a comment" />
      ) : (
        <p className="text-muted-foreground">
          <Link
            href={loginPath(pathname)}
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            Log in
          </Link>{" "}
          to join the conversation.
        </p>
      )}

      {comments.isPending && (
        <div role="status" className="mt-6 space-y-4">
          <span className="sr-only">Loading comments</span>
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-16 w-full" />
        </div>
      )}
      {comments.isError && (
        <div role="alert" className="mt-6 flex flex-wrap items-center gap-3">
          <p>Comments did not load.</p>
          <Button size="sm" variant="outline" onClick={() => void comments.refetch()}>
            Try again
          </Button>
        </div>
      )}
      {comments.isSuccess && threads.length === 0 && (
        <p className="mt-6 text-muted-foreground">No comments yet. Start the conversation.</p>
      )}

      <ul className="mt-6 space-y-6">
        {threads.map((thread) => (
          <li key={thread.id}>
            <CommentItem
              comment={thread}
              slug={slug}
              user={user}
              onReply={() => setReplyingTo(thread.id)}
            />
            {(thread.replies.length > 0 || replyingTo === thread.id) && (
              <div className="mt-3 space-y-4 border-l-2 pl-4 sm:ml-4">
                {thread.replies.map((reply) => (
                  <CommentItem
                    key={reply.id}
                    comment={reply}
                    slug={slug}
                    user={user}
                    onReply={() => setReplyingTo(thread.id)}
                  />
                ))}
                {replyingTo === thread.id && (
                  <CommentForm
                    slug={slug}
                    parentId={thread.id}
                    label={`Reply to ${thread.authorName}`}
                    onDone={() => setReplyingTo(undefined)}
                    onCancel={() => setReplyingTo(undefined)}
                  />
                )}
              </div>
            )}
          </li>
        ))}
      </ul>

      {comments.hasNextPage && (
        <Button
          variant="outline"
          className="mt-6"
          disabled={comments.isFetchingNextPage}
          onClick={() => void comments.fetchNextPage()}
        >
          {comments.isFetchingNextPage ? "Loading..." : "Show more comments"}
        </Button>
      )}
    </section>
  );
}

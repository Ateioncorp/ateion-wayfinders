"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { TextareaField } from "@/components/ui/field";
import { usePostComment } from "../hooks/useComments";

const MAX = 1000;

interface CommentFormProps {
  slug: string;
  parentId?: string;
  label: string;
  onDone?: () => void;
  onCancel?: () => void;
}

export function CommentForm({ slug, parentId, label, onDone, onCancel }: CommentFormProps) {
  const post = usePostComment(slug);
  const [text, setText] = useState("");
  const body = text.trim();

  return (
    <form
      className="space-y-2"
      onSubmit={(event) => {
        event.preventDefault();
        if (!body) return;
        post.mutate(
          { body, parentId },
          {
            onSuccess: () => {
              setText("");
              onDone?.();
            },
          },
        );
      }}
    >
      <TextareaField
        label={label}
        rows={parentId ? 2 : 3}
        maxLength={MAX}
        value={text}
        onChange={(event) => setText(event.target.value)}
        hint={`${MAX - text.length} characters left. Be kind: comments are public.`}
        error={post.error?.message}
      />
      <div className="flex gap-2">
        <Button type="submit" size="sm" disabled={!body || post.isPending}>
          {post.isPending ? "Posting..." : parentId ? "Reply" : "Comment"}
        </Button>
        {onCancel && (
          <Button type="button" size="sm" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
        )}
      </div>
    </form>
  );
}

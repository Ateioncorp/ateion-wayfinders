"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { ApiRequestError } from "@/lib/apiClient";
import { authKeys, type AuthUser } from "@/lib/session";
import { updateName } from "../api";

export function NameSettings({ name }: { name: string }) {
  const queryClient = useQueryClient();
  const [value, setValue] = useState(name);
  const save = useMutation({
    mutationFn: updateName,
    onSuccess: ({ displayName }) => {
      setValue(displayName);
      queryClient.setQueryData<AuthUser>(authKeys.me(), (user) => user && { ...user, displayName });
    },
  });
  const problem =
    save.error instanceof ApiRequestError
      ? (save.error.fieldErrors[0]?.message ?? save.error.message)
      : undefined;
  return (
    <form
      className="mt-10 flex flex-wrap items-start gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        save.mutate(value);
      }}
    >
      <div className="min-w-60 flex-1">
        <Field
          label="Your name"
          autoComplete="name"
          required
          maxLength={120}
          value={value}
          error={problem}
          hint={save.isSuccess && value === name ? "Saved" : undefined}
          onChange={(event) => setValue(event.target.value)}
        />
      </div>
      <Button
        type="submit"
        variant="outline"
        className="mt-7.5"
        disabled={save.isPending || value.trim() === name}
      >
        Save name
      </Button>
    </form>
  );
}

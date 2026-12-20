"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { FormError } from "@/components/shared/FormError";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { saveFile } from "@/lib/saveFile";
import { authKeys } from "@/lib/session";
import { sessionHint } from "@/lib/sessionHint";
import { deleteAccount, exportData, fetchAccount } from "../api";

function DeleteForm({ email, onCancel }: { email: string; onCancel: () => void }) {
  const queryClient = useQueryClient();
  const router = useRouter();
  const [proof, setProof] = useState("");
  const { data: account } = useQuery({
    queryKey: [...authKeys.all, "account"],
    queryFn: fetchAccount,
  });
  const remove = useMutation({
    mutationFn: deleteAccount,
    onSuccess: () => {
      sessionHint.clear();
      queryClient.clear();
      router.push("/");
    },
  });
  if (!account) return <p role="status">Loading</p>;
  const { hasPassword } = account;
  return (
    <form
      className="max-w-md space-y-5"
      onSubmit={(event) => {
        event.preventDefault();
        remove.mutate(hasPassword ? { password: proof } : { email: proof });
      }}
    >
      <p>
        This deletes your library, collections, history and waitlist entry. It cannot be undone.
      </p>
      <Field
        key={hasPassword ? "password" : "email"}
        label={hasPassword ? "Your password" : `Type ${email} to confirm`}
        type={hasPassword ? "password" : "email"}
        autoComplete={hasPassword ? "current-password" : "off"}
        required
        value={proof}
        onChange={(event) => setProof(event.target.value)}
      />
      <FormError message={remove.error?.message} />
      <div className="flex flex-wrap gap-3">
        <Button type="submit" variant="destructive" disabled={remove.isPending}>
          {remove.isPending ? "Deleting…" : "Delete my account"}
        </Button>
        <Button variant="outline" onClick={onCancel}>
          Keep my account
        </Button>
      </div>
    </form>
  );
}

export function DataSettings({ email }: { email: string }) {
  const [isDeleting, setIsDeleting] = useState(false);
  const download = useMutation({
    mutationFn: exportData,
    onSuccess: (data) =>
      saveFile("wayfinders-my-data.json", JSON.stringify(data, null, 2), "application/json"),
  });
  return (
    <section aria-labelledby="your-data" className="mt-12">
      <h2 id="your-data" className="text-2xl">
        Your data
      </h2>
      <p className="mt-2 mb-5 text-muted-foreground">
        Download everything we keep about you, or delete your account.
      </p>
      <FormError message={download.error?.message} />
      {isDeleting ? (
        <DeleteForm email={email} onCancel={() => setIsDeleting(false)} />
      ) : (
        <div className="flex flex-wrap gap-3">
          <Button variant="outline" disabled={download.isPending} onClick={() => download.mutate()}>
            Download my data
          </Button>
          <Button variant="outline" onClick={() => setIsDeleting(true)}>
            Delete my account
          </Button>
        </div>
      )}
    </section>
  );
}

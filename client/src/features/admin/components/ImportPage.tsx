"use client";

import { useMutation } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import { FormError } from "@/components/shared/FormError";
import { PageHeader } from "@/components/shared/PageHeader";
import { Button, buttonVariants } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { saveFile } from "@/lib/saveFile";
import { previewImport, runImport } from "../api";
import { useAdminChange } from "../hooks";
import { adminKeys } from "../keys";

const TEMPLATE = `title,url,format,category,summary,difficulty,language,source,creators,tags,access,duration_minutes,licence,prerequisites
"Example: replace this row",https://example.com/course,course,science-and-mathematics,"What it teaches and who it is for.",beginner,en,Example University,First Creator;Second Creator,optics;light,open,600,cc-by-4.0,Basic algebra
`;
const MAX_BYTES = 900_000;

export function ImportPage() {
  const [csv, setCsv] = useState("");
  const [fileProblem, setFileProblem] = useState<string>();
  const preview = useMutation({ mutationFn: previewImport });
  const run = useAdminChange(runImport, adminKeys.resources());

  const choose = async (file: File | undefined) => {
    run.reset();
    preview.reset();
    setFileProblem(undefined);
    setCsv("");
    if (!file) return;
    if (file.size > MAX_BYTES) return setFileProblem("This file is too large. Split it up.");
    const text = await file.text();
    setCsv(text);
    preview.mutate(text);
  };

  return (
    <>
      <PageHeader
        title="Import a CSV"
        intro="Add up to 300 resources at once. You see what will happen before anything is saved."
      >
        <Button
          variant="outline"
          onClick={() => saveFile("wayfinders-import.csv", TEMPLATE, "text/csv")}
        >
          Download a template
        </Button>
      </PageHeader>
      <div className="mt-8 max-w-xl space-y-5">
        <Field
          label="CSV file"
          type="file"
          accept=".csv,text/csv"
          className="py-2.5"
          error={fileProblem}
          hint="Put a semicolon between several categories, creators, tags or prerequisites."
          onChange={(event) => void choose(event.target.files?.[0])}
        />
        {preview.isPending && <p role="status">Checking the file</p>}
        <FormError message={(preview.error ?? run.error)?.message} />
      </div>

      {run.data ? (
        <div role="status" className="mt-8">
          <p className="font-display text-3xl">
            {run.data.createdCount === 1
              ? "1 draft added"
              : `${run.data.createdCount} drafts added`}
          </p>
          <Link
            href="/admin/resources?status=draft"
            className={buttonVariants({ className: "mt-4" })}
          >
            See the drafts
          </Link>
        </div>
      ) : (
        preview.data && (
          <section aria-label="Preview" className="mt-8">
            <div className="flex flex-wrap items-center gap-5">
              <Button
                disabled={preview.data.readyCount === 0 || run.isPending}
                onClick={() => run.mutate(csv)}
              >
                {run.isPending ? "Adding…" : `Add ${preview.data.readyCount} as drafts`}
              </Button>
              <p>
                {preview.data.rows.length - preview.data.readyCount} rows have a problem and will be
                skipped.
              </p>
            </div>
            <ul className="mt-6 border-t">
              {preview.data.rows.map(({ line, title, errors }) => (
                <li key={line} className="border-b py-3">
                  <p className="flex gap-4">
                    <span className="w-16 shrink-0 text-muted-foreground tabular-nums">
                      Line {line}
                    </span>
                    <span className="min-w-0 font-semibold break-words">{title}</span>
                    <span className="ml-auto shrink-0">
                      {errors.length === 0 ? "Ready" : "Skipped"}
                    </span>
                  </p>
                  {errors.map((error) => (
                    <p key={error} className="ml-20 text-destructive">
                      {error}
                    </p>
                  ))}
                </li>
              ))}
            </ul>
          </section>
        )
      )}
    </>
  );
}

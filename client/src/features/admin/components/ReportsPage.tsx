"use client";

import Link from "next/link";
import { useState } from "react";
import { FormError } from "@/components/shared/FormError";
import { PageHeader } from "@/components/shared/PageHeader";
import { Pager } from "@/components/shared/Pager";
import { StateMessage } from "@/components/shared/StateMessage";
import { Button } from "@/components/ui/button";
import { SelectField } from "@/components/ui/field";
import { updateReport } from "../api";
import { useAdminChange, useReports } from "../hooks";
import { adminKeys } from "../keys";
import { REPORT_STATUSES, REPORT_TYPES } from "../labels";
import type { Report } from "../types";
import { Options } from "./Options";

const day = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium" });

function ReportRow({ report }: { report: Report }) {
  const save = useAdminChange(
    (status: string) => updateReport(report.id, status),
    adminKeys.reports(),
  );
  return (
    <li className="grid gap-4 border-b py-6 sm:grid-cols-[1fr_11rem] sm:gap-8">
      <div className="min-w-0">
        <h2 className="text-xl">{REPORT_TYPES[report.reportType]}</h2>
        <p className="text-sm text-muted-foreground">
          {day.format(new Date(report.createdAt))}
          {report.reporterName && `, from ${report.reporterName}`}
          {report.reporterEmail && (
            <>
              {" "}
              <a href={`mailto:${report.reporterEmail}`} className="underline">
                {report.reporterEmail}
              </a>
            </>
          )}
        </p>
        <p className="mt-2 break-words whitespace-pre-line">{report.message}</p>
        {report.resource && (
          <Link
            href={`/admin/resources/${report.resource.id}`}
            className="mt-2 inline-block font-semibold underline underline-offset-4"
          >
            {report.resource.title}
          </Link>
        )}
        {report.reportType === "comment" && report.resource && (
          <p className="mt-2 text-sm">
            To remove it, open{" "}
            <Link
              href={`/resources/${report.resource.slug}`}
              className="font-semibold underline underline-offset-4"
            >
              the video page
            </Link>{" "}
            and choose Hide under the comment.
          </p>
        )}
        <FormError message={save.error?.message} />
      </div>
      <SelectField
        label="Status"
        value={report.status}
        disabled={save.isPending}
        onChange={(event) => save.mutate(event.target.value)}
      >
        <Options from={REPORT_STATUSES} />
      </SelectField>
    </li>
  );
}

export function ReportsPage() {
  const [query, setQuery] = useState({ type: "", status: "open", page: 1 });
  const { data, isPending, isError, refetch } = useReports(query);
  return (
    <>
      <PageHeader
        title="Reports"
        intro="Rights problems come first. Open the resource and set its rights to take it offline."
      />
      <div className="mt-8 grid max-w-md grid-cols-2 gap-4">
        <SelectField
          label="Kind"
          value={query.type}
          onChange={(event) => setQuery({ ...query, type: event.target.value, page: 1 })}
        >
          <option value="">All</option>
          <Options from={REPORT_TYPES} />
        </SelectField>
        <SelectField
          label="Show"
          value={query.status}
          onChange={(event) => setQuery({ ...query, status: event.target.value, page: 1 })}
        >
          <option value="">All</option>
          <Options from={REPORT_STATUSES} />
        </SelectField>
      </div>
      {isPending ? (
        <p role="status" className="mt-8">
          Loading the reports
        </p>
      ) : isError ? (
        <StateMessage
          isError
          title="The reports did not load"
          action={<Button onClick={() => void refetch()}>Load them again</Button>}
        />
      ) : data.items.length === 0 ? (
        <StateMessage title="No reports here" />
      ) : (
        <>
          <ul className="mt-6 border-t">
            {data.items.map((report) => (
              <ReportRow key={report.id} report={report} />
            ))}
          </ul>
          <Pager
            page={data.page}
            totalPages={data.totalPages}
            onPage={(page) => setQuery({ ...query, page })}
          />
        </>
      )}
    </>
  );
}

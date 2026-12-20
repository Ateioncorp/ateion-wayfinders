import type { Metadata } from "next";
import { PageHeader } from "@/components/shared/PageHeader";
import { TakedownForm } from "@/features/reports/components/TakedownForm";

export const metadata: Metadata = { title: "Report a rights problem" };

export default async function Page({ searchParams }: PageProps<"/takedown">) {
  const page = [(await searchParams).page].flat()[0] ?? "";
  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6 sm:py-16">
      <PageHeader
        title="Report a rights problem"
        intro="If something here uses your work in a way you did not agree to, tell us. We can take it offline while we look into it."
      />
      <div className="mt-9">
        <TakedownForm page={page} />
      </div>
    </div>
  );
}

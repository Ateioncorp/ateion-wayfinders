import type { ReactNode } from "react";

interface LegalPageProps {
  title: string;
  updated: string;
  children: ReactNode;
}

/** Plain text pages. The notice stays until ATEION's lawyer has approved the wording. */
export function LegalPage({ title, updated, children }: LegalPageProps) {
  return (
    <article className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
      <h1 className="text-5xl leading-none sm:text-6xl">{title}</h1>
      <p className="mt-4 text-muted-foreground">Last changed: {updated}</p>
      <p role="note" className="mt-6 rounded-md bg-premium px-4 py-3 text-premium-foreground">
        This is a draft. ATEION has not approved it yet, and details in [brackets] are missing.
      </p>
      <div className="mt-8 space-y-4 text-lg leading-relaxed [&_a]:underline [&_a]:underline-offset-4 [&_h2]:pt-6 [&_h2]:text-3xl [&_li]:ml-6 [&_li]:list-disc [&_ul]:space-y-2">
        {children}
      </div>
    </article>
  );
}

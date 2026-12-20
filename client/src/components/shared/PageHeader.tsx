import type { ReactNode } from "react";

interface PageHeaderProps {
  title: string;
  intro?: ReactNode;
  /** Buttons beside the title. */
  children?: ReactNode;
}

export function PageHeader({ title, intro, children }: PageHeaderProps) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
      <div>
        <h1 className="text-4xl leading-tight break-words sm:text-5xl">{title}</h1>
        {intro && <p className="mt-2 max-w-2xl text-lg text-muted-foreground">{intro}</p>}
      </div>
      {children && <div className="flex flex-wrap gap-3">{children}</div>}
    </div>
  );
}

export const pageWidth = "mx-auto w-full max-w-[88rem] px-4 py-10 sm:px-6 sm:py-14 lg:px-12";

import type { ReactNode } from "react";
import { StudyScene, type Chapter } from "@/components/illustrations/StudyScene";

interface AuthShellProps {
  title: string;
  intro?: ReactNode;
  chapter: Chapter;
  /** Books on the learner's shelf. */
  saved?: number;
  /** Says what the picture is showing, when it answers to the form. */
  caption?: string;
  children?: ReactNode;
}

/** The form beside the study. Phones show the form only. */
export function AuthShell({
  title,
  intro,
  chapter,
  saved = 3,
  caption,
  children,
}: AuthShellProps) {
  return (
    <div className="mx-auto grid max-w-6xl items-center gap-16 px-4 py-12 sm:px-6 lg:min-h-[calc(100dvh-9rem)] lg:grid-cols-2 lg:py-16">
      <div className="mx-auto w-full max-w-md">
        <h1 className="text-4xl leading-tight sm:text-5xl">{title}</h1>
        {intro && <div className="mt-3 text-lg text-muted-foreground">{intro}</div>}
        <div className="mt-8 space-y-5">{children}</div>
      </div>
      <figure className="hidden lg:block">
        <StudyScene
          chapter={chapter}
          saved={saved}
          className="w-full overflow-hidden rounded-3xl shadow-lg"
        />
        {caption && (
          <figcaption className="mt-6 text-center text-lg text-muted-foreground">
            {caption}
          </figcaption>
        )}
      </figure>
    </div>
  );
}

export const textLink =
  "font-semibold text-primary underline decoration-art-clay/50 decoration-2 underline-offset-4 transition-colors hover:decoration-art-clay";

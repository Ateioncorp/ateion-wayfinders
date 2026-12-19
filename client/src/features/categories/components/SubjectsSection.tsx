import { HydrationBoundary, dehydrate } from "@tanstack/react-query";
import { ScrollProgress } from "@/components/shared/ScrollProgress";
import { getQueryClient } from "@/lib/queryClient";
import { categoryTreeQuery } from "../queries";
import { SubjectMap } from "./SubjectMap";

/** Loads the subjects on the server, so they are in the first HTML. */
export async function SubjectsSection() {
  const queryClient = getQueryClient();
  // If the API is down, the page still renders and the browser asks again.
  await queryClient.prefetchQuery({ ...categoryTreeQuery, retry: false });
  return (
    <section
      id="subjects"
      aria-labelledby="subjects-title"
      className="starry overflow-x-clip bg-night text-night-foreground"
    >
      <ScrollProgress className="mx-auto max-w-[88rem] px-4 py-20 sm:px-6 lg:px-12 lg:py-32">
        <h2
          id="subjects-title"
          className="mb-12 max-w-4xl text-[2.5rem] leading-[1.04] sm:text-6xl xl:text-7xl"
        >
          Pick a subject and turn it towards you.
        </h2>
        <HydrationBoundary state={dehydrate(queryClient)}>
          <SubjectMap />
        </HydrationBoundary>
      </ScrollProgress>
    </section>
  );
}

import { SubjectsSection } from "@/features/categories/components/SubjectsSection";
import { DiscoverSection } from "@/features/landing/components/DiscoverSection";
import { FormatsSection } from "@/features/landing/components/FormatsSection";
import { JoinSection } from "@/features/landing/components/JoinSection";
import { StandardsSection } from "@/features/landing/components/StandardsSection";
import { StorySection } from "@/features/landing/components/StorySection";

/** Rebuild the page at most every 5 minutes, so new subjects appear. */
export const revalidate = 300;

/** The header, <main> and footer come from layout.tsx. */
export default function HomePage() {
  return (
    <>
      <StorySection />
      <SubjectsSection />
      <DiscoverSection />
      <FormatsSection />
      <StandardsSection />
      <JoinSection />
    </>
  );
}

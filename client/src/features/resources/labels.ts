import {
  BookOpen,
  Clapperboard,
  FileText,
  GraduationCap,
  Headphones,
  Library,
  Mic,
  Play,
  Shapes,
  Wrench,
  type LucideIcon,
} from "lucide-react";

export const FORMATS: Record<string, { name: string; icon: LucideIcon }> = {
  course: { name: "Course", icon: GraduationCap },
  video: { name: "Video or lecture", icon: Play },
  article: { name: "Article", icon: FileText },
  book: { name: "Book", icon: BookOpen },
  paper: { name: "Research paper", icon: Library },
  podcast: { name: "Podcast", icon: Mic },
  documentary: { name: "Documentary", icon: Clapperboard },
  audiobook: { name: "Audiobook", icon: Headphones },
  tool: { name: "Tool", icon: Wrench },
  other: { name: "Other", icon: Shapes },
};

export const LEVELS: Record<string, string> = {
  beginner: "Beginner",
  intermediate: "Intermediate",
  advanced: "Advanced",
  all_levels: "All levels",
};

export const ACCESS: Record<string, string> = {
  open: "Free and open",
  account_required: "Free, they ask you to sign up",
  paywalled: "They charge for it",
  ateion_premium: "Part of Premium",
};

export const DURATIONS: Record<string, string> = {
  short: "Under 30 minutes",
  medium: "30 minutes to 3 hours",
  long: "Over 3 hours",
};

export const formatName = (format: string) => FORMATS[format]?.name ?? "Resource";

export const languageName = (code: string) => {
  try {
    return new Intl.DisplayNames(["en"], { type: "language" }).of(code) ?? code;
  } catch {
    return code;
  }
};

export const durationText = (minutes: number) => {
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.round((minutes / 60) * 2) / 2;
  return hours === 1 ? "1 hour" : `${hours} hours`;
};

/** Says who the visitor is being sent to and what they will meet there. */
export const accessNote = (accessType: string, source: string) =>
  ({
    open: `Opens ${source} in a new tab. It is free to use there.`,
    account_required: `Opens ${source} in a new tab. It is free, but they ask you to sign up.`,
    paywalled: `Opens ${source} in a new tab. They charge for it; we get nothing from that.`,
  })[accessType] ?? `Opens ${source} in a new tab.`;

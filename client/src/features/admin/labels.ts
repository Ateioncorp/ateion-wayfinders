export const FORMATS = {
  course: "Course",
  video: "Video or lecture",
  article: "Article",
  book: "Book",
  paper: "Research paper",
  podcast: "Podcast",
  documentary: "Documentary",
  audiobook: "Audiobook",
  tool: "Tool",
  other: "Other",
};
export const LEVELS = {
  all_levels: "All levels",
  beginner: "Beginner",
  intermediate: "Intermediate",
  advanced: "Advanced",
};
export const ACCESS = {
  open: "Free and open",
  account_required: "Free, needs an account there",
  paywalled: "They charge for it",
};
export const TIERS = { free: "Free", premium: "Premium" };
export const STATUSES: Record<string, string> = {
  draft: "Draft",
  in_review: "In review",
  rights_check: "Rights check",
  approved: "Approved",
  published: "Live",
  archived: "Archived",
};
export const RIGHTS: Record<string, string> = {
  unchecked: "Not checked",
  cleared: "Cleared",
  restricted: "Restricted",
  takedown: "Taken down",
};
export const REPORT_TYPES: Record<string, string> = {
  takedown: "Rights problem",
  broken_link: "Broken link",
  topic_request: "Topic request",
  comment: "Comment",
};
export const REPORT_STATUSES: Record<string, string> = {
  open: "Open",
  in_progress: "In progress",
  resolved: "Resolved",
  rejected: "Rejected",
};

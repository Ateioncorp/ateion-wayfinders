export interface CategoryRef {
  id: string;
  name: string;
  slug: string;
}

/** What the explore page needs of a category. */
export interface CategoryOption extends CategoryRef {
  isLive: boolean;
  children?: CategoryOption[];
}

export interface ResourceCard {
  id: string;
  slug: string;
  title: string;
  summary: string | null;
  format: string;
  difficulty: string;
  language: string;
  sourceName: string | null;
  accessType: string;
  tier: "free" | "premium";
  durationMinutes: number | null;
  /** The video's own picture. null when there is none, and always for a Premium video. */
  thumbnailUrl?: string | null;
  category: CategoryRef | null;
  creators: string[];
  qualityLabels?: string[];
  qualityLabelSlugs?: string[];
}

export interface ResourceDetail extends ResourceCard {
  /** null for Premium: the link is asked for separately and needs an entitlement. */
  externalUrl: string | null;
  lastVerifiedAt: string | null;
  licence: { name: string; url: string | null } | null;
  prerequisites: string[];
  tags: string[];
  categories: CategoryRef[];
  related: ResourceCard[];
  interdisciplinaryLinks?: { why: string | null; resource: ResourceCard }[];
}

export interface FilterOptions {
  languages: string[];
  sources: string[];
}

export interface Collection {
  id: string;
  title: string;
  description: string | null;
  updatedAt: string;
}
export interface CollectionSummary extends Collection {
  resourceIds: string[];
}
export interface CollectionDetail extends Collection {
  items: ResourceCard[];
}

export interface ProgressItem {
  resource: ResourceCard;
  status: "not_started" | "in_progress" | "completed";
  note: string | null;
  completedAt: string | null;
  updatedAt: string;
}
export interface NoteItem {
  resource: ResourceCard;
  status: string;
  note: string;
  updatedAt: string;
}
export interface LearningGoal {
  id: string;
  title: string;
  description: string | null;
  targetDate: string | null;
  status: "active" | "achieved" | "archived";
  achievedAt: string | null;
  createdAt: string;
  updatedAt: string;
}
export interface EntitlementSummary {
  premium: boolean;
  entitlements: {
    source: string;
    startsAt: string;
    endsAt: string | null;
    plan: { code: string; name: string };
  }[];
}
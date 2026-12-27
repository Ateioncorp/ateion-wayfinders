export interface AdminResourceRow {
  id: string;
  title: string;
  format: string;
  sourceName: string | null;
  tier: string;
  rightsStatus: string;
  workflowStatus: string;
  updatedAt: string;
}

/** What the editor form sends. */
export interface ResourceBody {
  title: string;
  summary: string | null;
  format: string;
  difficulty: string;
  language: string;
  sourceName: string | null;
  externalUrl: string;
  accessType: string;
  tier: string;
  licenceId: string | null;
  primaryCategoryId: string;
  otherCategoryIds: string[];
  creators: string[];
  tags: string[];
  prerequisites: string[];
  durationMinutes: number | null;
}

export interface AdminResource extends Omit<ResourceBody, "primaryCategoryId"> {
  id: string;
  slug: string;
  primaryCategoryId: string | null;
  rightsStatus: string;
  rightsNotes: string | null;
  workflowStatus: string;
  isHandpicked: boolean;
  qualityLabels: { id: string; name: string; slug: string }[];
}

export interface Licence {
  id: string;
  code: string;
  name: string;
  allowsCommercial: boolean;
}

export interface AdminCategory {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  parentId: string | null;
  sortOrder: number;
  isLive: boolean;
  resourceCount: number;
}
export type CategoryBody = Pick<
  AdminCategory,
  "name" | "description" | "parentId" | "sortOrder" | "isLive"
>;

/** For menus: the public tree, which every staff role may read. */
export interface CategoryNode {
  id: string;
  name: string;
  children: { id: string; name: string }[];
}

export interface ImportPreview {
  readyCount: number;
  rows: { line: number; title: string; errors: string[] }[];
}

export interface Report {
  id: string;
  reportType: string;
  reporterName: string | null;
  reporterEmail: string | null;
  message: string;
  status: string;
  createdAt: string;
  resource: { id: string; title: string; slug: string; workflowStatus: string } | null;
}

export interface QualityLabel {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  isActive: boolean;
  createdAt: string;
  _count: { resources: number };
}

export interface AdminCollectionRow {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  isFeatured: boolean;
  featuredRank: number | null;
  createdAt: string;
  updatedAt: string;
  _count: { collectionItems: number };
}

export interface AdminCollectionDetail extends AdminCollectionRow {
  items: {
    position: number;
    note: string | null;
    resource: { id: string; title: string; slug: string; workflowStatus: string };
  }[];
}

export interface AdminPathwayRow {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  difficulty: string;
  workflowStatus: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  category: { id: string; name: string; slug: string } | null;
  _count: { pathwayStages: number; pathwayEnrollments: number };
}

export interface AdminPathwayStage {
  id: string;
  position: number;
  title: string;
  description: string | null;
  items: {
    resourceId: string;
    isOptional: boolean;
    position: number;
    resource: { id: string; title: string; slug: string; workflowStatus: string };
  }[];
}

export interface AdminPathwayDetail {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  difficulty: string;
  workflowStatus: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  category: { id: string; name: string; slug: string } | null;
  stages: AdminPathwayStage[];
}

export interface PlanAdmin {
  id: string;
  code: string;
  name: string;
  description: string | null;
  pricePaise: number;
  currency: string;
  billingInterval: "month" | "year" | null;
  features: Record<string, unknown> | null;
  isPublic: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  _count: { entitlements: number; waitlistEntries: number; betaCohorts: number };
}

export interface PlanBody {
  code?: string;
  name?: string;
  description?: string | null;
  pricePaise?: number;
  currency?: string;
  billingInterval?: "month" | "year" | null;
  features?: Record<string, unknown> | null;
  isPublic?: boolean;
  isActive?: boolean;
}

export interface AdminEntitlement {
  id: string;
  status: string;
  source: string;
  startsAt: string;
  endsAt: string | null;
  revokedAt: string | null;
  createdAt: string;
  user: { id: string; email: string; displayName: string };
  plan: { id: string; code: string; name: string };
}

export type StaffRole = "editor" | "reviewer" | "admin" | "super_admin";

export interface AdminUser {
  id: string;
  email: string;
  displayName: string;
  status: "active" | "suspended";
  mfaEnabled: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  roles: string[];
}

export interface WaitlistAdminRow {
  id: string;
  email: string;
  createdAt: string;
  invitedAt: string | null;
  plan: { id: string; code: string; name: string };
  user: { id: string; displayName: string } | null;
}

export interface BetaCohortRow {
  id: string;
  name: string;
  accessEndsAt: string;
  maxMembers: number | null;
  createdAt: string;
  plan: { id: string; code: string; name: string };
  memberCount: number;
}

export interface BetaCohortBody {
  name?: string;
  planId?: string;
  accessEndsAt?: string;
  maxMembers?: number | null;
}

export interface BetaAdminMember {
  id: string;
  status: string;
  startsAt: string;
  endsAt: string | null;
  revokedAt: string | null;
  createdAt: string;
  user: { id: string; email: string; displayName: string };
}

export interface BetaSurveyQuestion {
  label: string;
  options: string[];
}

export interface AdminBetaSurvey {
  id: string;
  title: string;
  description: string | null;
  questions: BetaSurveyQuestion[];
  isActive: boolean;
  closesAt: string | null;
  createdAt: string;
  _count: { responses: number };
}

export interface BetaSurveyBody {
  title?: string;
  description?: string | null;
  questions?: BetaSurveyQuestion[];
  isActive?: boolean;
  closesAt?: string | null;
}

export interface BetaAdminFeedback {
  id: string;
  kind: "idea" | "bug" | "other";
  message: string;
  createdAt: string;
  cohort: { id: string; name: string } | null;
}

export interface BetaSurveyResults {
  survey: { id: string; title: string; responseCount: number };
  questions: { label: string; options: { option: string; count: number }[] }[];
}

export interface AnalyticsOverview {
  range: { days: number; since: string };
  resources: { total: number; published: number; premiumPublished: number };
  people: { totalUsers: number; waitlistTotal: number; waitlistNew: number };
  access: { activeEntitlements: number; activeBetaMembers: number };
  searches: {
    zeroResultCount: number;
    topZeroResultQueries: { query: string; count: number }[];
  };
}

export interface ZeroResultSearch {
  id: string;
  queryText: string;
  resultCount: number;
  createdAt: string;
}

export interface LinkHealthRow {
  id: string;
  title: string;
  slug: string;
  externalUrl: string;
  workflowStatus: string;
  linkStatus: "unknown" | "ok" | "broken" | "redirected";
  linkCheckedAt: string | null;
  linkFailCount: number;
  updatedAt: string;
}

export interface ResourceLink {
  id: string;
  relation: "related" | "interdisciplinary";
  whyText: string | null;
  createdAt: string;
  toResource: { id: string; title: string; slug: string; workflowStatus: string };
}

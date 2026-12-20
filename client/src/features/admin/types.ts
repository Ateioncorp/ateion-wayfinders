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

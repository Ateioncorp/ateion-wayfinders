import { apiClient } from "@/lib/apiClient";
import type { ResourceCard } from "@/features/resources/types";

export interface PathwayCategory {
  id: string;
  name: string;
  slug: string;
}

export interface PathwaySummary {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  difficulty: string;
  updatedAt: string;
  category: PathwayCategory | null;
  stageCount: number;
  resourceCount: number;
}

export interface PathwayItem {
  resource: ResourceCard;
  isOptional: boolean;
  status: "not_started" | "in_progress" | "completed";
  completed: boolean;
}

export interface PathwayStage {
  id: string;
  position: number;
  title: string;
  description: string | null;
  items: PathwayItem[];
}

export interface PathwayProgress {
  pathway: {
    id: string;
    slug: string;
    title: string;
    description: string | null;
    difficulty: string;
    category: PathwayCategory | null;
  };
  enrolledAt: string | null;
  completedAt: string | null;
  progress: {
    totalItems: number;
    completedItems: number;
    requiredItems: number;
    completedRequired: number;
    percent: number;
    complete: boolean;
  };
  stages: PathwayStage[];
}

export interface MyPathway {
  startedAt: string;
  completedAt: string | null;
  slug: string;
  title: string;
  description: string | null;
  difficulty: string;
  category: PathwayCategory | null;
}

export const fetchPathways = () => apiClient.get<PathwaySummary[]>("/pathways");

export const fetchPathway = (slug: string) =>
  apiClient.get<PathwayProgress>(`/pathways/${encodeURIComponent(slug)}`);

export const fetchPathwayProgress = (slug: string) =>
  apiClient.get<PathwayProgress>(`/pathways/${encodeURIComponent(slug)}/progress`);

export const startPathway = (slug: string) =>
  apiClient.post<PathwayProgress>(`/pathways/${encodeURIComponent(slug)}/start`);

export const fetchMyPathways = () => apiClient.get<MyPathway[]>("/pathways/mine");

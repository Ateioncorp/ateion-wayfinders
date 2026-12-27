import { apiClient } from "@/lib/apiClient";
import type { ResourceCard } from "@/features/resources/types";

export interface CuratedCollectionSummary {
  id: string;
  slug: string;
  title: string;
  description: string | null;
  featuredRank: number | null;
  updatedAt: string;
  resourceCount: number;
}

export interface CuratedCollectionDetail {
  slug: string;
  title: string;
  description: string | null;
  updatedAt: string;
  items: ResourceCard[];
}

export const fetchCuratedCollections = () =>
  apiClient.get<CuratedCollectionSummary[]>("/collections");

export const fetchCuratedCollection = (slug: string) =>
  apiClient.get<CuratedCollectionDetail>(`/collections/${encodeURIComponent(slug)}`);

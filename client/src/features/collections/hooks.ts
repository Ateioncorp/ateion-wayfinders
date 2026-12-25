import { useQuery } from "@tanstack/react-query";
import { fetchCuratedCollection, fetchCuratedCollections } from "./api";
import { curatedCollectionKeys } from "./keys";

export const useCuratedCollections = () =>
  useQuery({
    queryKey: curatedCollectionKeys.list(),
    queryFn: fetchCuratedCollections,
  });

export const useCuratedCollection = (slug: string) =>
  useQuery({
    queryKey: curatedCollectionKeys.detail(slug),
    queryFn: () => fetchCuratedCollection(slug),
  });

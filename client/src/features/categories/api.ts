import { apiClient } from "@/lib/apiClient";
import type { CategoryWithChildren } from "./types";

export const fetchCategories = () => apiClient.get<CategoryWithChildren[]>("/categories");

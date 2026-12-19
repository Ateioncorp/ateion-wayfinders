import { useQuery } from "@tanstack/react-query";
import { categoryTreeQuery } from "../queries";

export const useCategories = () => useQuery(categoryTreeQuery);

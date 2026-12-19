export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  /** false = shown as coming soon */
  isLive: boolean;
}

export interface CategoryWithChildren extends Category {
  children: Category[];
}

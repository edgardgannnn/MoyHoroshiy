export type ProductCategory = string;

export type FilterCategory = string;

export type SortOption = 'popular' | 'cheap' | 'expensive';

export interface Product {
  id: number;
  name: string;
  category: ProductCategory;
  price: number;
  oldPrice: number | null;
  weight?: string;
  emoji?: string;
  image?: string | null;
  badge?: string | null;
  popular?: number;
  desc?: string;
  isAvailable?: boolean;
}

export interface CategoryItem {
  id: string; // slug
  dbId?: number;
  name: string;
  icon: string;
  sortOrder?: number;
  isVisible?: boolean;
}

export interface StoryItem {
  emoji: string;
  title: string;
  text: string;
  cta: string;
  cat: FilterCategory;
}

export interface AdminUser {
  id: string;
  email: string;
}

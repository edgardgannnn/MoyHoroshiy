export type ProductCategory =
  | 'first_courses'
  | 'second_courses'
  | 'shashlik'
  | 'lula'
  | 'grill_veg'
  | 'salads'
  | 'sauces'
  | 'drinks';

export type FilterCategory = 'all' | 'mangal_all' | ProductCategory;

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
}

export interface CategoryItem {
  id: string;
  name: string;
  icon: string;
}

export interface StoryItem {
  emoji: string;
  title: string;
  text: string;
  cta: string;
  cat: FilterCategory;
}

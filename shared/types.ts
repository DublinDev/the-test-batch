import type { Switches } from './switches';

export type CategoryId = 'pastries' | 'bread' | 'cakes' | 'biscuits';
export type DietaryTag = 'vegan' | 'vegetarian' | 'gluten-free' | 'nut-free';
export type Allergen = 'gluten' | 'milk' | 'eggs' | 'nuts' | 'soya' | 'sesame';

export interface BakeOption {
  id: string;
  label: string;
  priceCents: number;
}

export interface Review {
  author: string;
  rating: number;
  text: string;
}

export interface Bake {
  id: number;
  slug: string;
  name: string;
  category: CategoryId;
  summary: string;
  description: string;
  /** Price of the first option, in euro cents. Used for sorting and cards. */
  priceCents: number;
  options: BakeOption[];
  dietary: DietaryTag[];
  allergens: Allergen[];
  rating: number;
  featured: boolean;
  image: string;
  reviews: Review[];
}

export type BakeSummary = Omit<Bake, 'description' | 'reviews'>;

export interface BakeListResponse {
  items: BakeSummary[];
  total: number;
  page: number;
  pageSize: number;
  pageCount: number;
  query: string;
}

export interface BasketLine {
  id: string;
  bakeId: number;
  slug: string;
  name: string;
  image: string;
  optionId: string;
  optionLabel: string;
  unitPriceCents: number;
  quantity: number;
  lineTotalCents: number;
}

export interface Basket {
  items: BasketLine[];
  itemCount: number;
  totalCents: number;
}

export type Role = 'customer' | 'admin';

export interface User {
  id: string;
  email: string;
  name: string;
  role: Role;
}

export interface SandboxState {
  /** null until the first write. Nothing is stored for visitors who only browse. */
  id: string | null;
  switches: Switches;
  expiresAt: string | null;
}

export interface ApiError {
  error: { code: string; message: string; fields?: Record<string, string> };
}

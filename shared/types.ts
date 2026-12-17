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

/** How many of one bake are on the shelf right now. Answered by GET /api/stock/:slug. */
export interface StockLevel {
  slug: string;
  /** 0 means sold out. The page says "Only N left" from 5 down. */
  available: number;
  checkedAt: string;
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
  /** Which attempt of a test this sandbox belongs to. 0 unless the sandbox was created with a higher number. */
  attempt: number;
  expiresAt: string | null;
}

export interface ApiError {
  error: { code: string; message: string; fields?: Record<string, string> };
}

export type OrderStatus = 'received' | 'baking' | 'ready' | 'collected';

export interface Order {
  id: string;
  /** The number shown to customers, for example TB-1001. Numbering restarts in every sandbox. */
  number: string;
  status: OrderStatus;
  createdAt: string;
  name: string;
  email: string;
  phone: string;
  cakeMessage: string;
  shop: string;
  shopName: string;
  date: string;
  time: string;
  items: BasketLine[];
  totalCents: number;
  cardLast4: string;
}

export interface CollectionOptions {
  shops: { id: string; name: string; address: string }[];
  days: { date: string; label: string }[];
  times: string[];
}

export interface Email {
  id: string;
  to: string;
  subject: string;
  body: string;
  sentAt: string;
}

export interface SiteConfig {
  /** Origin of the payment service. It is a different origin from the shop on purpose. */
  payOrigin: string;
}

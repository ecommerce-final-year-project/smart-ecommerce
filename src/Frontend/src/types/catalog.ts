export interface ProductListItem {
  id: string;
  name: string | null;
  brand: string | null;
  category: string | null;
  lowestPrice: number | null;
  epeyScore: number | null;
  userScore: number | null;
  imageUrl: string | null;
}

export interface ProductDetail extends ProductListItem {
  source: string | null;
  url: string | null;
  loadedAt: string | null;
  specs: Record<string, string>;
}

export interface CategoryCount {
  category: string;
  productCount: number;
}

export interface PagedResult<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
}

export type ProductSortOption = "score_desc" | "price_asc" | "price_desc" | "name_asc";

export interface ProductQueryParams {
  search?: string;
  category?: string;
  brand?: string;
  minPrice?: number;
  maxPrice?: number;
  sort?: ProductSortOption;
  page?: number;
  pageSize?: number;
}

import { apiFetch } from "./client";
import type {
  CategoryCount,
  PagedResult,
  ProductDetail,
  ProductListItem,
  ProductQueryParams,
} from "../types/catalog";

export const catalogApi = {
  getProducts(params: ProductQueryParams = {}, signal?: AbortSignal): Promise<PagedResult<ProductListItem>> {
    const searchParams = new URLSearchParams();

    if (params.search?.trim()) searchParams.set("search", params.search.trim());
    if (params.category?.trim()) searchParams.set("category", params.category.trim());
    if (params.brand?.trim()) searchParams.set("brand", params.brand.trim());
    if (params.minPrice !== undefined && !Number.isNaN(params.minPrice)) {
      searchParams.set("minPrice", String(params.minPrice));
    }
    if (params.maxPrice !== undefined && !Number.isNaN(params.maxPrice)) {
      searchParams.set("maxPrice", String(params.maxPrice));
    }
    if (params.sort) searchParams.set("sort", params.sort);
    if (params.page && params.page > 1) searchParams.set("page", String(params.page));
    if (params.pageSize) searchParams.set("pageSize", String(params.pageSize));

    const qs = searchParams.toString();
    return apiFetch<PagedResult<ProductListItem>>(`/api/products${qs ? `?${qs}` : ""}`, { signal });
  },

  getProductById(id: string, signal?: AbortSignal): Promise<ProductDetail> {
    return apiFetch<ProductDetail>(`/api/products/${id}`, { signal });
  },

  getCategories(signal?: AbortSignal): Promise<CategoryCount[]> {
    return apiFetch<CategoryCount[]>("/api/products/categories", { signal });
  },

  getBrands(category?: string, signal?: AbortSignal): Promise<string[]> {
    const qs = category?.trim() ? `?category=${encodeURIComponent(category.trim())}` : "";
    return apiFetch<string[]>(`/api/products/brands${qs}`, { signal });
  },
};

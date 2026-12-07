import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { LayoutGrid, List, SlidersHorizontal, X } from "lucide-react";
import { catalogApi } from "../api/catalogApi";
import { getCategoryLabel } from "../data/categoryGroups";
import { FilterSidebar } from "../components/FilterSidebar";
import { Pagination } from "../components/Pagination";
import { ProductCard } from "../components/ProductCard";
import type {
  CategoryCount,
  PagedResult,
  ProductListItem,
  ProductSortOption,
} from "../types/catalog";

export function CatalogPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const search = searchParams.get("search") ?? "";
  const category = searchParams.get("category") ?? "";
  const brand = searchParams.get("brand") ?? "";
  const minPrice = searchParams.get("minPrice") ?? "";
  const maxPrice = searchParams.get("maxPrice") ?? "";
  const sort = (searchParams.get("sort") as ProductSortOption) || "score_desc";
  const page = Math.max(1, Number(searchParams.get("page")) || 1);

  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const [categories, setCategories] = useState<CategoryCount[]>([]);
  const [brands, setBrands] = useState<string[]>([]);
  const [result, setResult] = useState<PagedResult<ProductListItem> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const updateParams = useCallback(
    (updates: Record<string, string | null>, resetPage = true) => {
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev);
        for (const [key, value] of Object.entries(updates)) {
          if (value === null || value === "") {
            next.delete(key);
          } else {
            next.set(key, value);
          }
        }
        if (resetPage) {
          next.delete("page");
        }
        return next;
      });
    },
    [setSearchParams]
  );

  // Load categories once
  useEffect(() => {
    const controller = new AbortController();
    catalogApi
      .getCategories(controller.signal)
      .then(setCategories)
      .catch(() => {});
    return () => controller.abort();
  }, []);

  // Load brands whenever selected category changes
  useEffect(() => {
    const controller = new AbortController();
    catalogApi
      .getBrands(category || undefined, controller.signal)
      .then(setBrands)
      .catch(() => setBrands([]));
    return () => controller.abort();
  }, [category]);

  // Load paginated products
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);

    catalogApi
      .getProducts(
        {
          search: search || undefined,
          category: category || undefined,
          brand: brand || undefined,
          minPrice: minPrice ? Number(minPrice) : undefined,
          maxPrice: maxPrice ? Number(maxPrice) : undefined,
          sort,
          page,
          pageSize: 20,
        },
        controller.signal
      )
      .then((res) => {
        setError(null);
        setResult(res);
      })
      .catch((err) => {
        if ((err as Error).name !== "AbortError") {
          setError(err instanceof Error ? err.message : "Ürünler yüklenemedi.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [search, category, brand, minPrice, maxPrice, sort, page]);

  const clearAllFilters = () => {
    setSearchParams({});
  };

  const activeChips: Array<{ label: string; onRemove: () => void }> = [];
  if (search) activeChips.push({ label: `Arama: "${search}"`, onRemove: () => updateParams({ search: null }) });
  if (category) {
    activeChips.push({
      label: `Kategori: ${getCategoryLabel(category)}`,
      onRemove: () => updateParams({ category: null, brand: null }),
    });
  }
  if (brand) activeChips.push({ label: `Marka: ${brand}`, onRemove: () => updateParams({ brand: null }) });
  if (minPrice) activeChips.push({ label: `Min: ${minPrice} TL`, onRemove: () => updateParams({ minPrice: null }) });
  if (maxPrice) activeChips.push({ label: `Max: ${maxPrice} TL`, onRemove: () => updateParams({ maxPrice: null }) });

  return (
    <div className="mx-auto max-w-[1320px] px-4 pt-6 sm:px-6">
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[270px_1fr]">
        {/* Desktop Sidebar */}
        <div className="hidden lg:block">
          <FilterSidebar
            categories={categories}
            brands={brands}
            selectedCategory={category}
            selectedBrand={brand}
            minPrice={minPrice}
            maxPrice={maxPrice}
            onCategoryChange={(cat) => updateParams({ category: cat || null, brand: null })}
            onBrandChange={(br) => updateParams({ brand: br || null })}
            onPriceApply={(min, max) => updateParams({ minPrice: min || null, maxPrice: max || null })}
            onClearAll={clearAllFilters}
          />
        </div>

        {/* Main Content */}
        <section className="min-w-0">
          {/* Toolbar */}
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gray-200 bg-white px-4 py-3 shadow-xs">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileFiltersOpen((prev) => !prev)}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-gray-200 px-3 text-xs font-semibold text-gray-700 hover:bg-gray-50 lg:hidden"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                Filtreler
              </button>

              <p className="text-xs text-gray-600 sm:text-sm">
                {loading ? (
                  "Ürünler yükleniyor..."
                ) : (
                  <>
                    <strong className="text-gray-900">
                      {(result?.totalCount ?? 0).toLocaleString("tr-TR")}
                    </strong>{" "}
                    ürün bulundu
                  </>
                )}
              </p>
            </div>

            <div className="flex items-center gap-2.5">
              <select
                aria-label="Sıralama"
                value={sort}
                onChange={(e) => updateParams({ sort: e.target.value })}
                className="h-9 rounded-lg border border-gray-200 bg-white px-3 text-xs font-medium text-gray-700 outline-none focus:border-brand"
              >
                <option value="score_desc">Sıralama: Epey Puanı (Yüksek → Düşük)</option>
                <option value="price_asc">En Düşük Fiyat</option>
                <option value="price_desc">En Yüksek Fiyat</option>
                <option value="name_asc">İsim (A → Z)</option>
              </select>

              <div className="hidden items-center rounded-lg border border-gray-200 p-0.5 sm:flex">
                <button
                  type="button"
                  onClick={() => setViewMode("grid")}
                  aria-label="Izgara görünümü"
                  className={`rounded-md p-1.5 transition ${
                    viewMode === "grid" ? "bg-brand-soft text-brand" : "text-gray-500 hover:text-gray-800"
                  }`}
                >
                  <LayoutGrid className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("list")}
                  aria-label="Liste görünümü"
                  className={`rounded-md p-1.5 transition ${
                    viewMode === "list" ? "bg-brand-soft text-brand" : "text-gray-500 hover:text-gray-800"
                  }`}
                >
                  <List className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Mobile Filters */}
          {mobileFiltersOpen && (
            <div className="mb-4 lg:hidden">
              <FilterSidebar
                categories={categories}
                brands={brands}
                selectedCategory={category}
                selectedBrand={brand}
                minPrice={minPrice}
                maxPrice={maxPrice}
                onCategoryChange={(cat) => {
                  updateParams({ category: cat || null, brand: null });
                  setMobileFiltersOpen(false);
                }}
                onBrandChange={(br) => updateParams({ brand: br || null })}
                onPriceApply={(min, max) => {
                  updateParams({ minPrice: min || null, maxPrice: max || null });
                  setMobileFiltersOpen(false);
                }}
                onClearAll={() => {
                  clearAllFilters();
                  setMobileFiltersOpen(false);
                }}
              />
            </div>
          )}

          {/* Active Filter Chips */}
          {activeChips.length > 0 && (
            <div className="mb-4 flex flex-wrap items-center gap-2">
              {activeChips.map((chip) => (
                <button
                  key={chip.label}
                  type="button"
                  onClick={chip.onRemove}
                  className="inline-flex items-center gap-1.5 rounded-full border border-brand/30 bg-brand-soft px-3 py-1 text-xs font-medium text-brand-dark transition hover:bg-brand/15"
                >
                  <span>{chip.label}</span>
                  <X className="h-3.5 w-3.5" />
                </button>
              ))}
              <button
                type="button"
                onClick={clearAllFilters}
                className="text-xs font-semibold text-gray-500 hover:text-brand"
              >
                Tümünü Temizle
              </button>
            </div>
          )}

          {/* Error State */}
          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-800">
              <p className="font-semibold">Veriler yüklenirken hata oluştu</p>
              <p className="mt-1 text-xs">{error}</p>
            </div>
          )}

          {/* Product List / Grid */}
          {loading ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <div
                  key={i}
                  className="h-80 animate-pulse rounded-xl border border-gray-200 bg-white p-4"
                >
                  <div className="mb-4 h-44 rounded-lg bg-gray-100" />
                  <div className="mb-2 h-3 w-1/3 rounded bg-gray-100" />
                  <div className="mb-2 h-4 w-5/6 rounded bg-gray-100" />
                  <div className="h-4 w-2/3 rounded bg-gray-100" />
                </div>
              ))}
            </div>
          ) : result && result.items.length > 0 ? (
            <>
              <div
                className={
                  viewMode === "list"
                    ? "flex flex-col gap-3"
                    : "grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3"
                }
              >
                {result.items.map((product) => (
                  <ProductCard key={product.id} product={product} viewMode={viewMode} />
                ))}
              </div>

              <Pagination
                page={result.page}
                totalPages={result.totalPages}
                onPageChange={(nextPage) => {
                  updateParams({ page: nextPage > 1 ? String(nextPage) : null }, false);
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
              />
            </>
          ) : (
            !error && (
              <div className="rounded-xl border border-gray-200 bg-white p-10 text-center">
                <p className="text-base font-semibold text-gray-900">Aradığınız kriterlere uygun ürün bulunamadı.</p>
                <p className="mt-1 text-xs text-gray-500">
                  Filtreleri daraltmayı veya arama terimini değiştirmeyi deneyebilirsiniz.
                </p>
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="mt-4 rounded-xl bg-brand px-4 py-2 text-xs font-semibold text-white hover:bg-brand-hover"
                >
                  Filtreleri Sıfırla
                </button>
              </div>
            )
          )}
        </section>
      </div>
    </div>
  );
}

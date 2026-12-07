import { useEffect, useMemo, useState } from "react";
import { RotateCcw, Search } from "lucide-react";
import type { CategoryCount } from "../types/catalog";
import { getCategoryLabel } from "../data/categoryGroups";

interface FilterSidebarProps {
  categories: CategoryCount[];
  brands: string[];
  selectedCategory: string;
  selectedBrand: string;
  minPrice: string;
  maxPrice: string;
  onCategoryChange: (category: string) => void;
  onBrandChange: (brand: string) => void;
  onPriceApply: (min: string, max: string) => void;
  onClearAll: () => void;
}

export function FilterSidebar({
  categories,
  brands,
  selectedCategory,
  selectedBrand,
  minPrice,
  maxPrice,
  onCategoryChange,
  onBrandChange,
  onPriceApply,
  onClearAll,
}: FilterSidebarProps) {
  const [catQuery, setCatQuery] = useState("");
  const [brandQuery, setBrandQuery] = useState("");
  const [localMin, setLocalMin] = useState(minPrice);
  const [localMax, setLocalMax] = useState(maxPrice);

  useEffect(() => {
    setLocalMin(minPrice);
    setLocalMax(maxPrice);
  }, [minPrice, maxPrice]);

  const filteredCategories = useMemo(() => {
    const q = catQuery.trim().toLocaleLowerCase("tr-TR");
    if (!q) return categories;
    return categories.filter((c) => {
      const label = getCategoryLabel(c.category).toLocaleLowerCase("tr-TR");
      return label.includes(q) || c.category.toLocaleLowerCase("tr-TR").includes(q);
    });
  }, [categories, catQuery]);

  const filteredBrands = useMemo(() => {
    const q = brandQuery.trim().toLocaleLowerCase("tr-TR");
    if (!q) return brands;
    return brands.filter((b) => b.toLocaleLowerCase("tr-TR").includes(q));
  }, [brands, brandQuery]);

  const totalProducts = useMemo(
    () => categories.reduce((sum, c) => sum + c.productCount, 0),
    [categories]
  );

  const hasActiveFilters = Boolean(selectedCategory || selectedBrand || minPrice || maxPrice);

  return (
    <aside className="rounded-xl border border-gray-200 bg-white p-4 shadow-xs">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-sm font-bold text-gray-900">Filtreler</h2>
        {hasActiveFilters && (
          <button
            type="button"
            onClick={() => {
              setLocalMin("");
              setLocalMax("");
              onClearAll();
            }}
            className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:text-brand-hover"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Temizle
          </button>
        )}
      </div>

      {/* Categories */}
      <div className="border-t border-gray-100 pt-4">
        <h3 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-gray-500">
          Kategoriler ({categories.length})
        </h3>
        <div className="relative mb-2.5">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={catQuery}
            onChange={(e) => setCatQuery(e.target.value)}
            placeholder="Kategori ara..."
            className="h-8 w-full rounded-lg border border-gray-200 pr-2.5 pl-8 text-xs text-gray-900 outline-none focus:border-brand"
          />
        </div>

        <ul className="max-h-60 space-y-0.5 overflow-y-auto pr-1">
          <li>
            <button
              type="button"
              onClick={() => onCategoryChange("")}
              className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs transition ${
                selectedCategory === ""
                  ? "bg-brand-soft font-semibold text-brand-dark"
                  : "text-gray-700 hover:bg-gray-50"
              }`}
            >
              <span>Tüm Kategoriler</span>
              <span className="text-[11px] text-gray-400">
                {totalProducts > 0 ? totalProducts.toLocaleString("tr-TR") : ""}
              </span>
            </button>
          </li>
          {filteredCategories.map((c) => {
            const active = selectedCategory === c.category;
            return (
              <li key={c.category}>
                <button
                  type="button"
                  onClick={() => onCategoryChange(active ? "" : c.category)}
                  className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs transition ${
                    active
                      ? "bg-brand-soft font-semibold text-brand-dark"
                      : "text-gray-700 hover:bg-gray-50"
                  }`}
                >
                  <span className="truncate">{getCategoryLabel(c.category)}</span>
                  <span className="shrink-0 text-[11px] text-gray-400">{c.productCount}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      {/* Brands */}
      <div className="mt-4 border-t border-gray-100 pt-4">
        <h3 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-gray-500">
          Marka ({brands.length})
        </h3>
        {brands.length > 8 && (
          <div className="relative mb-2.5">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={brandQuery}
              onChange={(e) => setBrandQuery(e.target.value)}
              placeholder="Marka ara..."
              className="h-8 w-full rounded-lg border border-gray-200 pr-2.5 pl-8 text-xs text-gray-900 outline-none focus:border-brand"
            />
          </div>
        )}

        <div className="max-h-48 space-y-1 overflow-y-auto pr-1">
          {filteredBrands.length === 0 ? (
            <p className="py-1 text-xs text-gray-400">Marka bulunamadı.</p>
          ) : (
            filteredBrands.map((brand) => {
              const checked = selectedBrand === brand;
              return (
                <label
                  key={brand}
                  className="flex cursor-pointer items-center gap-2 rounded-md px-1.5 py-1 text-xs text-gray-700 hover:bg-gray-50"
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => onBrandChange(checked ? "" : brand)}
                    className="h-3.5 w-3.5 rounded accent-brand"
                  />
                  <span className="truncate">{brand}</span>
                </label>
              );
            })
          )}
        </div>
      </div>

      {/* Price Range */}
      <form
        className="mt-4 border-t border-gray-100 pt-4"
        onSubmit={(e) => {
          e.preventDefault();
          onPriceApply(localMin, localMax);
        }}
      >
        <h3 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-gray-500">
          Fiyat Aralığı (TL)
        </h3>
        <div className="mb-2.5 grid grid-cols-2 gap-2">
          <input
            type="number"
            min={0}
            data-price="min"
            value={localMin}
            onChange={(e) => setLocalMin(e.target.value)}
            placeholder="En az"
            className="h-9 w-full rounded-lg border border-gray-200 px-2.5 text-xs text-gray-900 outline-none focus:border-brand"
          />
          <input
            type="number"
            min={0}
            data-price="max"
            value={localMax}
            onChange={(e) => setLocalMax(e.target.value)}
            placeholder="En çok"
            className="h-9 w-full rounded-lg border border-gray-200 px-2.5 text-xs text-gray-900 outline-none focus:border-brand"
          />
        </div>
        <button
          type="submit"
          className="h-9 w-full rounded-lg bg-brand text-xs font-semibold text-white transition hover:bg-brand-hover"
        >
          Fiyatı Uygula
        </button>
      </form>
    </aside>
  );
}

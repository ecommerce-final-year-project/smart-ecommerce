import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Check, ShoppingCart, Star } from "lucide-react";
import type { ProductListItem } from "../types/catalog";
import { useAuth } from "../context/AuthContext";
import { useBasket } from "../context/BasketContext";
import { getCategoryLabel } from "../data/categoryGroups";
import { buildProductPath, formatPrice, formatScore } from "../utils/format";
import { ProductImage } from "./ProductImage";

interface ProductCardProps {
  product: ProductListItem;
  viewMode?: "grid" | "list";
}

export function ProductCard({ product, viewMode = "grid" }: ProductCardProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const { addItem } = useBasket();
  const [adding, setAdding] = useState(false);
  const [added, setAdded] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);

  const title = product.name?.trim() || "İsimsiz Ürün";
  const brand = product.brand?.trim();
  const categoryLabel = getCategoryLabel(product.category);
  const epeyScore = formatScore(product.epeyScore);
  const userScore = formatScore(product.userScore);
  const detailUrl = buildProductPath(product.id);
  const hasValidPrice =
    typeof product.lowestPrice === "number" &&
    !Number.isNaN(product.lowestPrice) &&
    product.lowestPrice > 0;

  const handleQuickAdd = async () => {
    if (!hasValidPrice) {
      return;
    }

    if (!user) {
      navigate("/login", { state: { from: location.pathname + location.search } });
      return;
    }

    setAddError(null);
    setAdding(true);
    try {
      await addItem({
        productId: product.id,
        quantity: 1,
      });
      setAdded(true);
      setTimeout(() => setAdded(false), 1800);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Ürün sepete eklenemedi.";
      setAddError(msg);
      setTimeout(() => setAddError(null), 3500);
    } finally {
      setAdding(false);
    }
  };

  if (viewMode === "list") {
    return (
      <article className="group flex flex-col gap-4 rounded-xl border border-gray-200 bg-white p-4 shadow-xs transition hover:border-gray-300 hover:shadow-md sm:flex-row sm:items-center">
        <Link
          to={detailUrl}
          className="relative flex h-32 w-full shrink-0 items-center justify-center overflow-hidden rounded-lg bg-gray-50 p-3 sm:h-28 sm:w-36"
        >
          {epeyScore && (
            <span className="absolute top-2 left-2 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700">
              {epeyScore} Puan
            </span>
          )}
          <ProductImage src={product.imageUrl} alt={title} className="max-h-full max-w-full object-contain" />
        </Link>

        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            {brand && <span className="font-semibold uppercase tracking-wide text-brand-dark">{brand}</span>}
            <span className="rounded-md bg-gray-100 px-2 py-0.5 font-medium text-gray-600">{categoryLabel}</span>
          </div>

          <Link
            to={detailUrl}
            className="line-clamp-2 text-base font-semibold text-gray-900 transition group-hover:text-brand"
          >
            {title}
          </Link>

          <div className="flex items-center gap-1.5 text-xs text-gray-500">
            <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
            <span className="font-semibold text-gray-700">{userScore ?? "—"}</span>
            <span>Kullanıcı Puanı</span>
          </div>

          {addError && (
            <p className="text-xs font-medium text-red-600">{addError}</p>
          )}
        </div>

        <div className="flex shrink-0 items-center justify-between gap-3 border-t border-gray-100 pt-3 sm:flex-col sm:items-end sm:border-t-0 sm:border-l sm:pt-0 sm:pl-5">
          <span className="text-lg font-bold text-gray-900">{formatPrice(product.lowestPrice)}</span>
          <div className="flex items-center gap-2">
            <Link
              to={detailUrl}
              className="inline-flex h-9 items-center justify-center rounded-lg border border-gray-200 bg-white px-3.5 text-xs font-semibold text-gray-700 transition hover:border-brand hover:text-brand"
            >
              İncele
            </Link>
            <button
              type="button"
              disabled={adding || !hasValidPrice}
              onClick={handleQuickAdd}
              title={hasValidPrice ? "Sepete Ekle" : "Fiyat bilgisi olmadığı için sepete eklenemez"}
              aria-label={hasValidPrice ? "Sepete Ekle" : "Fiyat bilgisi yok"}
              className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${
                !hasValidPrice
                  ? "bg-gray-200 text-gray-500"
                  : added
                    ? "bg-emerald-600 text-white"
                    : "bg-brand text-white hover:bg-brand-hover"
              }`}
            >
              {added ? <Check className="h-3.5 w-3.5" /> : <ShoppingCart className="h-3.5 w-3.5" />}
              {!hasValidPrice ? "Fiyat Yok" : added ? "Eklendi" : "Sepete Ekle"}
            </button>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className="group flex flex-col rounded-xl border border-gray-200 bg-white p-4 shadow-xs transition hover:-translate-y-0.5 hover:border-gray-300 hover:shadow-md">
      <Link
        to={detailUrl}
        className="relative mb-3.5 flex h-44 items-center justify-center overflow-hidden rounded-lg bg-gray-50 p-3"
      >
        {epeyScore && (
          <span className="absolute top-2.5 left-2.5 z-10 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11.5px] font-bold text-emerald-700">
            {epeyScore} Puan
          </span>
        )}
        <ProductImage
          src={product.imageUrl}
          alt={title}
          className="max-h-full max-w-full object-contain transition duration-200 group-hover:scale-105"
        />
      </Link>

      <div className="mb-1 flex items-center justify-between gap-2">
        <span className="truncate text-[11.5px] font-semibold uppercase tracking-wide text-brand-dark">
          {brand || categoryLabel}
        </span>
      </div>

      <Link
        to={detailUrl}
        className="mb-2 line-clamp-2 min-h-[2.75rem] text-sm font-semibold leading-snug text-gray-900 transition group-hover:text-brand"
      >
        {title}
      </Link>

      <div className="mb-3.5 flex items-center gap-1.5 text-xs text-gray-500">
        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
        <span className="font-semibold text-gray-700">{userScore ?? "—"}</span>
        <span>Kullanıcı Puanı</span>
      </div>

      <div className="mt-auto border-t border-gray-100 pt-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-base font-bold tracking-tight text-gray-900">
            {formatPrice(product.lowestPrice)}
          </span>
          <div className="flex items-center gap-1.5">
            <Link
              to={detailUrl}
              className="inline-flex h-8 items-center justify-center rounded-lg border border-gray-200 bg-white px-2.5 text-xs font-semibold text-gray-700 transition hover:border-brand hover:bg-brand-soft hover:text-brand-dark"
            >
              İncele
            </Link>
            <button
              type="button"
              disabled={adding || !hasValidPrice}
              onClick={handleQuickAdd}
              title={hasValidPrice ? "Sepete Ekle" : "Fiyat bilgisi olmadığı için sepete eklenemez"}
              aria-label={hasValidPrice ? "Sepete Ekle" : "Fiyat bilgisi yok"}
              className={`inline-flex h-8 w-8 items-center justify-center rounded-lg transition disabled:cursor-not-allowed disabled:opacity-50 ${
                !hasValidPrice
                  ? "bg-gray-200 text-gray-400"
                  : added
                    ? "bg-emerald-600 text-white"
                    : "bg-brand text-white hover:bg-brand-hover"
              }`}
            >
              {added ? <Check className="h-3.5 w-3.5" /> : <ShoppingCart className="h-3.5 w-3.5" />}
            </button>
          </div>
        </div>

        {addError && (
          <p className="mt-2 rounded-lg bg-red-50 px-2 py-1 text-[11px] font-medium text-red-600">
            {addError}
          </p>
        )}
      </div>
    </article>
  );
}

import { Link } from "react-router-dom";
import { Star } from "lucide-react";
import type { ProductListItem } from "../types/catalog";
import { getCategoryLabel } from "../data/categoryGroups";
import { buildProductPath, formatPrice, formatScore } from "../utils/format";
import { ProductImage } from "./ProductImage";

interface ProductCardProps {
  product: ProductListItem;
  viewMode?: "grid" | "list";
}

export function ProductCard({ product, viewMode = "grid" }: ProductCardProps) {
  const title = product.name?.trim() || "İsimsiz Ürün";
  const brand = product.brand?.trim();
  const categoryLabel = getCategoryLabel(product.category);
  const epeyScore = formatScore(product.epeyScore);
  const userScore = formatScore(product.userScore);
  const detailUrl = buildProductPath(product.id);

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
        </div>

        <div className="flex shrink-0 items-center justify-between gap-3 border-t border-gray-100 pt-3 sm:flex-col sm:items-end sm:border-t-0 sm:border-l sm:pt-0 sm:pl-5">
          <span className="text-lg font-bold text-gray-900">{formatPrice(product.lowestPrice)}</span>
          <Link
            to={detailUrl}
            className="inline-flex h-9 items-center justify-center rounded-lg bg-brand px-4 text-xs font-semibold text-white transition hover:bg-brand-hover"
          >
            Ürünü İncele
          </Link>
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

      <div className="mt-auto flex items-center justify-between gap-2 border-t border-gray-100 pt-3">
        <span className="text-base font-bold tracking-tight text-gray-900">
          {formatPrice(product.lowestPrice)}
        </span>
        <Link
          to={detailUrl}
          className="inline-flex h-8 items-center justify-center rounded-lg border border-gray-200 bg-white px-3 text-xs font-semibold text-gray-700 transition hover:border-brand hover:bg-brand-soft hover:text-brand-dark"
        >
          İncele
        </Link>
      </div>
    </article>
  );
}

import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, CheckCircle2, Search, ShoppingCart, Star } from "lucide-react";
import { catalogApi } from "../api/catalogApi";
import { getCategoryLabel } from "../data/categoryGroups";
import { ProductImage } from "../components/ProductImage";
import type { ProductDetail } from "../types/catalog";
import { formatPrice, formatScore } from "../utils/format";

export function ProductDetailPage() {
  const params = useParams();
  const productId = params["*"] ?? "";

  const [product, setProduct] = useState<ProductDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [specFilter, setSpecFilter] = useState("");
  const [cartToast, setCartToast] = useState(false);

  useEffect(() => {
    if (!productId) {
      setError("Geçersiz ürün kimliği.");
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    setLoading(true);
    setError(null);
    setSpecFilter("");

    catalogApi
      .getProductById(productId, controller.signal)
      .then((item) => {
        setError(null);
        setProduct(item);
      })
      .catch((err) => {
        if ((err as Error).name !== "AbortError") {
          setError(err instanceof Error ? err.message : "Ürün detayı yüklenemedi.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [productId]);

  const specEntries = useMemo(() => {
    if (!product?.specs) return [];
    const entries = Object.entries(product.specs);
    const q = specFilter.trim().toLocaleLowerCase("tr-TR");
    if (!q) return entries;
    return entries.filter(
      ([k, v]) =>
        k.toLocaleLowerCase("tr-TR").includes(q) || v.toLocaleLowerCase("tr-TR").includes(q)
    );
  }, [product, specFilter]);

  if (loading) {
    return (
      <div className="mx-auto max-w-[1320px] px-4 pt-8 sm:px-6">
        <div className="h-96 animate-pulse rounded-2xl border border-gray-200 bg-white p-6" />
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="mx-auto max-w-[1320px] px-4 pt-8 sm:px-6">
        <div className="rounded-2xl border border-red-200 bg-white p-8 text-center">
          <p className="text-base font-semibold text-gray-900">{error ?? "Ürün bulunamadı."}</p>
          <Link
            to="/products"
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-brand px-4 py-2 text-xs font-semibold text-white hover:bg-brand-hover"
          >
            <ArrowLeft className="h-4 w-4" />
            Kataloğa Dön
          </Link>
        </div>
      </div>
    );
  }

  const title = product.name?.trim() || "İsimsiz Ürün";
  const categoryLabel = getCategoryLabel(product.category);
  const epeyScore = formatScore(product.epeyScore);
  const userScore = formatScore(product.userScore);

  return (
    <div className="mx-auto max-w-[1320px] px-4 pt-6 sm:px-6">
      {/* Breadcrumb */}
      <nav aria-label="Konum" className="mb-4 flex flex-wrap items-center gap-2 text-xs text-gray-500">
        <Link to="/" className="hover:text-brand">
          Anasayfa
        </Link>
        <span>/</span>
        {product.category && (
          <>
            <Link
              to={`/products?category=${encodeURIComponent(product.category)}`}
              className="hover:text-brand"
            >
              {categoryLabel}
            </Link>
            <span>/</span>
          </>
        )}
        <span className="truncate font-medium text-gray-800">{title}</span>
      </nav>

      {/* Main Summary Card */}
      <div className="grid grid-cols-1 gap-8 rounded-2xl border border-gray-200 bg-white p-6 shadow-xs lg:grid-cols-[420px_1fr] lg:p-8">
        <div className="flex h-80 items-center justify-center rounded-xl bg-gray-50 p-6 sm:h-96">
          <ProductImage
            src={product.imageUrl}
            alt={title}
            className="max-h-full max-w-full object-contain"
            iconClassName="h-16 w-16 text-gray-300"
          />
        </div>

        <div className="flex flex-col">
          <div className="flex flex-wrap items-center gap-2">
            {product.brand && (
              <Link
                to={`/products?brand=${encodeURIComponent(product.brand)}`}
                className="rounded-md bg-brand-soft px-2.5 py-1 text-xs font-bold uppercase tracking-wide text-brand-dark hover:bg-brand/15"
              >
                {product.brand}
              </Link>
            )}
            <span className="rounded-md bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-600">
              {categoryLabel}
            </span>
          </div>

          <h1 className="mt-3 text-xl font-extrabold leading-snug text-gray-900 sm:text-2xl">
            {title}
          </h1>

          {/* Scores */}
          <div className="mt-4 flex flex-wrap items-center gap-3">
            {epeyScore && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
                Epey Puanı: {epeyScore}
              </span>
            )}
            <span className="inline-flex items-center gap-1 rounded-full border border-gray-200 bg-gray-50 px-3 py-1 text-xs font-medium text-gray-700">
              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
              <strong>{userScore ?? "—"}</strong> Kullanıcı Puanı
            </span>
          </div>

          {/* Price Box */}
          <div className="mt-6 rounded-xl border border-gray-100 bg-gray-50 p-5">
            <p className="text-xs font-medium text-gray-500">En Düşük Piyasa Fiyatı</p>
            <p className="mt-1 text-3xl font-extrabold tracking-tight text-gray-900">
              {formatPrice(product.lowestPrice)}
            </p>
          </div>

          {/* Actions */}
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setCartToast(true);
                setTimeout(() => setCartToast(false), 3500);
              }}
              className="inline-flex h-11 items-center gap-2 rounded-xl bg-brand px-6 text-sm font-semibold text-white transition hover:bg-brand-hover"
            >
              <ShoppingCart className="h-4 w-4" />
              Sepete Ekle
            </button>
          </div>

          {cartToast && (
            <div className="mt-4 inline-flex items-center gap-2 rounded-xl border border-brand/30 bg-brand-soft px-4 py-2.5 text-xs font-medium text-brand-dark">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-brand" />
              Sepet servisi (Redis / BasketService) bir sonraki adımda entegre edilecektir.
            </div>
          )}
        </div>
      </div>

      {/* Technical Specs */}
      <section className="mt-8 rounded-2xl border border-gray-200 bg-white p-6 shadow-xs sm:p-8">
        <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-lg font-bold text-gray-900">Teknik Özellikler</h2>
            <p className="text-xs text-gray-500">
              Toplam {Object.keys(product.specs ?? {}).length} özellik listeleniyor
            </p>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={specFilter}
              onChange={(e) => setSpecFilter(e.target.value)}
              placeholder="Özelliklerde ara..."
              className="h-9 w-full rounded-lg border border-gray-200 pr-3 pl-8 text-xs text-gray-900 outline-none focus:border-brand"
            />
          </div>
        </div>

        {specEntries.length === 0 ? (
          <p className="py-6 text-center text-xs text-gray-500">
            Gösterilecek teknik özellik bulunamadı.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-x-8 md:grid-cols-2">
            {specEntries.map(([key, value], index) => (
              <div
                key={key}
                className={`flex items-baseline justify-between gap-4 border-b border-gray-100 px-3 py-2.5 text-xs ${
                  index % 2 === 0 ? "bg-gray-50/70" : "bg-white"
                }`}
              >
                <span className="font-medium text-gray-600">{key}</span>
                <span className="text-right font-semibold text-gray-900">{value}</span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

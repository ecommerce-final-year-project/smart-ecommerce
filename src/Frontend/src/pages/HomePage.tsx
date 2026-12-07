import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Layers, ShieldCheck, Sparkles } from "lucide-react";
import { catalogApi } from "../api/catalogApi";
import { CATEGORY_GROUPS } from "../data/categoryGroups";
import { ProductCard } from "../components/ProductCard";
import type { CategoryCount, ProductListItem } from "../types/catalog";

interface ShowcaseSectionConfig {
  title: string;
  subtitle: string;
  category: string;
}

const SHOWCASE_SECTIONS: ShowcaseSectionConfig[] = [
  {
    title: "Öne Çıkan Akıllı Telefonlar",
    subtitle: "En yüksek Epey puanına sahip popüler modeller",
    category: "akilli-telefonlar",
  },
  {
    title: "Popüler Laptoplar",
    subtitle: "İş, eğitim ve oyun için öne çıkan dizüstü bilgisayarlar",
    category: "laptop",
  },
  {
    title: "Ev & Yaşam Teknolojileri",
    subtitle: "Akıllı robot süpürgeler ve ev yardımcıları",
    category: "robot-supurge",
  },
  {
    title: "Oyun & Ses Ekipmanları",
    subtitle: "Yüksek puanlı kulaklık modelleri",
    category: "kulaklik",
  },
];

export function HomePage() {
  const [sections, setSections] = useState<Record<string, ProductListItem[]>>({});
  const [categories, setCategories] = useState<CategoryCount[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadShowcases = (signal?: AbortSignal) => {
    setLoading(true);
    setError(null);

    Promise.all([
      catalogApi.getCategories(signal),
      Promise.all(
        SHOWCASE_SECTIONS.map(async (sec) => {
          const res = await catalogApi.getProducts(
            { category: sec.category, page: 1, pageSize: 4, sort: "score_desc" },
            signal
          );
          return [sec.category, res.items] as const;
        })
      ),
    ])
      .then(([cats, entries]) => {
        setError(null);
        setCategories(cats);
        setSections(Object.fromEntries(entries));
      })
      .catch((err) => {
        if ((err as Error).name !== "AbortError") {
          setError(
            err instanceof Error
              ? err.message
              : "Vitrin ürünleri yüklenirken bir hata oluştu."
          );
        }
      })
      .finally(() => {
        if (!signal?.aborted) {
          setLoading(false);
        }
      });
  };

  useEffect(() => {
    const controller = new AbortController();
    loadShowcases(controller.signal);
    return () => controller.abort();
  }, []);

  const totalProducts = categories.reduce((sum, c) => sum + c.productCount, 0);
  const totalCategories = categories.length;
  const formattedProductCount = totalProducts > 0 ? totalProducts.toLocaleString("tr-TR") : "—";
  const formattedCategoryCount = totalCategories > 0 ? String(totalCategories) : "—";

  return (
    <div className="mx-auto max-w-[1320px] px-4 pt-6 sm:px-6">
      {/* Subtle Restrained Welcome Strip */}
      <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-xs sm:p-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-soft px-3 py-1 text-xs font-semibold text-brand-dark">
              <Sparkles className="h-3.5 w-3.5 text-brand" />
              Akıllı Ürün Keşfi ve Karşılaştırma
            </span>
            <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-gray-900 sm:text-3xl">
              Teknoloji Ürünlerini Tek Çatı Altında Keşfet
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-gray-600">
              {totalProducts > 0 && totalCategories > 0 ? (
                <>
                  <strong>{formattedCategoryCount}</strong> farklı kategoride{" "}
                  <strong>{formattedProductCount}</strong> ürünü fiyat, puan ve detaylı teknik
                  özelliklerine göre filtreleyip karşılaştırabilirsiniz.
                </>
              ) : (
                "Farklı kategorilerdeki teknoloji ürünlerini fiyat, puan ve detaylı teknik özelliklerine göre filtreleyip karşılaştırabilirsiniz."
              )}
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-3">
              <Link
                to="/products"
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-brand px-5 text-sm font-semibold text-white transition hover:bg-brand-hover"
              >
                Tüm Kataloğu Keşfet
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/products?category=akilli-telefonlar"
                className="inline-flex h-10 items-center rounded-xl border border-gray-200 bg-white px-4 text-sm font-semibold text-gray-700 transition hover:border-brand hover:text-brand"
              >
                Akıllı Telefonlar
              </Link>
              <Link
                to="/products?category=laptop"
                className="inline-flex h-10 items-center rounded-xl border border-gray-200 bg-white px-4 text-sm font-semibold text-gray-700 transition hover:border-brand hover:text-brand"
              >
                Laptoplar
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:w-[390px]">
            <div className="rounded-xl border border-gray-100 bg-gray-50 p-3.5">
              <p className="text-xl font-extrabold text-brand">{formattedProductCount}</p>
              <p className="mt-0.5 text-xs font-medium text-gray-600">Aktif Ürün</p>
            </div>
            <div className="rounded-xl border border-gray-100 bg-gray-50 p-3.5">
              <p className="text-xl font-extrabold text-brand">{formattedCategoryCount}</p>
              <p className="mt-0.5 text-xs font-medium text-gray-600">Kategori</p>
            </div>
            <div className="col-span-2 rounded-xl border border-gray-100 bg-gray-50 p-3.5 sm:col-span-1">
              <p className="flex items-center gap-1 text-sm font-bold text-gray-900">
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
                Detaylı
              </p>
              <p className="mt-1 text-xs font-medium text-gray-600">Teknik Özellik</p>
            </div>
          </div>
        </div>
      </section>

      {/* 7 Category Groups Quick Cards */}
      <section className="mt-6">
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-7">
          {CATEGORY_GROUPS.map((group) => (
            <Link
              key={group.id}
              to={`/products?category=${encodeURIComponent(group.slugs[0])}`}
              className="flex flex-col justify-between rounded-xl border border-gray-200 bg-white p-3.5 shadow-xs transition hover:border-brand hover:bg-brand-soft/40"
            >
              <Layers className="mb-2 h-4 w-4 text-brand" />
              <span className="text-xs font-semibold leading-snug text-gray-800">{group.label}</span>
              <span className="mt-1 text-[11px] text-gray-400">{group.slugs.length} alt kategori</span>
            </Link>
          ))}
        </div>
      </section>

      {/* Error State */}
      {error && (
        <div className="mt-8 rounded-xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
          <p className="font-semibold">Katalog verileri alınamadı</p>
          <p className="mt-1 text-xs text-amber-800">{error}</p>
          <button
            type="button"
            onClick={() => loadShowcases()}
            className="mt-3 rounded-lg bg-brand px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-brand-hover"
          >
            Tekrar Dene
          </button>
        </div>
      )}

      {/* 4 Live Product Showcase Rows */}
      <div className="mt-8 space-y-10">
        {SHOWCASE_SECTIONS.map((sec) => {
          const items = sections[sec.category] ?? [];

          return (
            <section key={sec.category}>
              <div className="mb-4 flex items-end justify-between gap-4">
                <div>
                  <h2 className="text-lg font-bold text-gray-900 sm:text-xl">{sec.title}</h2>
                  <p className="text-xs text-gray-500">{sec.subtitle}</p>
                </div>
                <Link
                  to={`/products?category=${encodeURIComponent(sec.category)}`}
                  className="shrink-0 text-xs font-semibold text-brand hover:underline"
                >
                  Tümünü Gör →
                </Link>
              </div>

              {loading ? (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {Array.from({ length: 4 }).map((_, i) => (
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
              ) : items.length > 0 ? (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {items.map((item) => (
                    <ProductCard key={item.id} product={item} />
                  ))}
                </div>
              ) : (
                !error && (
                  <p className="rounded-xl border border-gray-200 bg-white p-6 text-center text-xs text-gray-500">
                    Bu kategoride henüz ürün bulunamadı.
                  </p>
                )
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}

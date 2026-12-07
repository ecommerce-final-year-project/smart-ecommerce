import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight, LogIn, Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { orderApi } from "../api/orderApi";
import { useAuth } from "../context/AuthContext";
import { useBasket } from "../context/BasketContext";
import { getCategoryLabel } from "../data/categoryGroups";
import { ProductImage } from "../components/ProductImage";
import { buildProductPath, formatPrice } from "../utils/format";

export function CartPage() {
  const navigate = useNavigate();
  const { user, isLoading: authLoading } = useAuth();
  const {
    items,
    totalItems,
    totalPrice,
    isLoading,
    isMutating,
    updateQuantity,
    removeItem,
    clearBasket,
    refreshBasket,
  } = useBasket();

  const [error, setError] = useState<string | null>(null);
  const [city, setCity] = useState("");
  const [phone, setPhone] = useState("");
  const [shippingAddress, setShippingAddress] = useState("");
  const [note, setNote] = useState("");
  const [submittingOrder, setSubmittingOrder] = useState(false);

  const cartSignature = useMemo(
    () => items.map((i) => `${i.productId}:${i.quantity}`).join("|"),
    [items]
  );
  const [idempotencyKey, setIdempotencyKey] = useState(() => crypto.randomUUID());

  useEffect(() => {
    setIdempotencyKey(crypto.randomUUID());
  }, [cartSignature]);

  if (authLoading || (user && isLoading && items.length === 0)) {
    return (
      <div className="mx-auto max-w-[1320px] px-4 pt-8 sm:px-6">
        <div className="h-64 animate-pulse rounded-2xl border border-gray-200 bg-white p-6" />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="mx-auto max-w-lg px-4 pt-12">
        <div className="rounded-2xl border border-gray-200 bg-white p-8 text-center shadow-xs">
          <span className="mx-auto mb-3 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-brand-soft text-brand">
            <LogIn className="h-6 w-6" />
          </span>
          <h1 className="text-lg font-bold text-gray-900">Sepetinizi Görmek İçin Giriş Yapın</h1>
          <p className="mt-1.5 text-xs text-gray-500">
            Sepetiniz hesabınıza özel olarak Redis üzerinde saklanır.
          </p>
          <div className="mt-5 flex justify-center gap-3">
            <Link
              to="/login"
              state={{ from: "/cart" }}
              className="inline-flex h-10 items-center rounded-xl bg-brand px-5 text-xs font-semibold text-white transition hover:bg-brand-hover"
            >
              Giriş Yap
            </Link>
            <Link
              to="/products"
              className="inline-flex h-10 items-center rounded-xl border border-gray-200 bg-white px-4 text-xs font-semibold text-gray-700 hover:bg-gray-50"
            >
              Ürünlere Göz At
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-lg px-4 pt-12">
        <div className="rounded-2xl border border-gray-200 bg-white p-8 text-center shadow-xs">
          <span className="mx-auto mb-3 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-gray-100 text-gray-400">
            <ShoppingBag className="h-6 w-6" />
          </span>
          <h1 className="text-lg font-bold text-gray-900">Sepetiniz Şu Anda Boş</h1>
          <p className="mt-1.5 text-xs text-gray-500">
            Katalogdaki ürünleri inceleyip beğendiklerinizi sepetinize ekleyebilirsiniz.
          </p>
          <Link
            to="/products"
            className="mt-5 inline-flex h-10 items-center gap-2 rounded-xl bg-brand px-5 text-xs font-semibold text-white transition hover:bg-brand-hover"
          >
            Alışverişe Başla
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    );
  }

  const handleUpdateQty = async (productId: string, nextQuantity: number) => {
    setError(null);
    try {
      await updateQuantity(productId, nextQuantity);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sepet güncellenemedi.");
    }
  };

  const handleRemove = async (productId: string) => {
    setError(null);
    try {
      await removeItem(productId);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Ürün sepetten çıkarılamadı.");
    }
  };

  const handleClear = async () => {
    setError(null);
    try {
      await clearBasket();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sepet temizlenemedi.");
    }
  };

  return (
    <div className="mx-auto max-w-[1320px] px-4 pt-6 sm:px-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-gray-900 sm:text-2xl">Sepetim</h1>
          <p className="text-xs text-gray-500">Sepetinizde {totalItems} adet ürün bulunuyor</p>
        </div>

        <button
          type="button"
          disabled={isMutating}
          onClick={handleClear}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 text-xs font-semibold text-red-700 transition hover:bg-red-100 disabled:opacity-50"
        >
          <Trash2 className="h-3.5 w-3.5" />
          Sepeti Temizle
        </button>
      </div>

      {error && (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[1fr_340px]">
        {/* Cart Items */}
        <div className="space-y-3">
          {items.map((item) => {
            const detailUrl = buildProductPath(item.productId);
            const lineTotal = item.unitPrice * item.quantity;

            return (
              <article
                key={item.productId}
                className="flex flex-col gap-4 rounded-2xl border border-gray-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center"
              >
                <Link
                  to={detailUrl}
                  className="flex h-24 w-full shrink-0 items-center justify-center rounded-xl bg-gray-50 p-2 sm:w-24"
                >
                  <ProductImage
                    src={item.imageUrl}
                    alt={item.productName}
                    className="max-h-full max-w-full object-contain"
                  />
                </Link>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 text-[11px]">
                    {item.brand && (
                      <span className="font-bold uppercase tracking-wide text-brand-dark">
                        {item.brand}
                      </span>
                    )}
                    {item.category && (
                      <span className="rounded-md bg-gray-100 px-2 py-0.5 font-medium text-gray-600">
                        {getCategoryLabel(item.category)}
                      </span>
                    )}
                  </div>

                  <Link
                    to={detailUrl}
                    className="mt-1 line-clamp-2 block text-sm font-semibold text-gray-900 hover:text-brand"
                  >
                    {item.productName}
                  </Link>

                  <p className="mt-1 text-xs text-gray-500">
                    Birim fiyat: <strong className="text-gray-700">{formatPrice(item.unitPrice)}</strong>
                  </p>
                </div>

                {/* Quantity & Subtotal */}
                <div className="flex items-center justify-between gap-4 border-t border-gray-100 pt-3 sm:border-t-0 sm:pt-0">
                  <div className="inline-flex items-center rounded-xl border border-gray-200 bg-gray-50 p-0.5">
                    <button
                      type="button"
                      disabled={isMutating}
                      aria-label="Adedi azalt"
                      onClick={() => handleUpdateQty(item.productId, item.quantity - 1)}
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-700 transition hover:bg-white disabled:opacity-50"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="min-w-8 text-center text-xs font-bold text-gray-900">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      disabled={isMutating || item.quantity >= 99}
                      aria-label="Adedi artır"
                      onClick={() => handleUpdateQty(item.productId, item.quantity + 1)}
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-700 transition hover:bg-white disabled:opacity-50"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="text-right">
                    <p className="text-sm font-bold text-gray-900">{formatPrice(lineTotal)}</p>
                    <button
                      type="button"
                      disabled={isMutating}
                      onClick={() => handleRemove(item.productId)}
                      className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-red-600 hover:underline disabled:opacity-50"
                    >
                      <Trash2 className="h-3 w-3" />
                      Kaldır
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>

        {/* Sticky Order Summary & Checkout Form */}
        <aside className="rounded-2xl border border-gray-200 bg-white p-6 shadow-xs lg:sticky lg:top-32">
          <h2 className="text-base font-bold text-gray-900">Sipariş Özeti</h2>

          <dl className="mt-4 space-y-2.5 border-b border-gray-100 pb-4 text-xs">
            <div className="flex justify-between text-gray-600">
              <dt>Toplam Ürün</dt>
              <dd className="font-semibold text-gray-900">{totalItems} adet</dd>
            </div>
            <div className="flex justify-between text-gray-600">
              <dt>Ara Toplam</dt>
              <dd className="font-semibold text-gray-900">{formatPrice(totalPrice)}</dd>
            </div>
            <div className="flex justify-between text-gray-600">
              <dt>Kargo</dt>
              <dd className="font-semibold text-emerald-600">Ücretsiz</dd>
            </div>
          </dl>

          <div className="mt-4 flex items-baseline justify-between">
            <span className="text-sm font-semibold text-gray-700">Genel Toplam</span>
            <span className="text-xl font-extrabold text-gray-900">{formatPrice(totalPrice)}</span>
          </div>

          <form
            className="mt-5 space-y-3 border-t border-gray-100 pt-4"
            onSubmit={async (e: FormEvent) => {
              e.preventDefault();
              setError(null);

              const phoneRegex = /^\+?[0-9\s\-()]{10,20}$/;
              if (!phoneRegex.test(phone.trim())) {
                setError("Geçerli bir telefon numarası giriniz (ör. 0555 123 45 67).");
                return;
              }

              setSubmittingOrder(true);
              try {
                const order = await orderApi.createOrder(
                  {
                    city,
                    phone,
                    shippingAddress,
                    note: note.trim() ? note : undefined,
                  },
                  idempotencyKey
                );
                await refreshBasket();
                navigate("/orders", { state: { createdOrderNumber: order.orderNumber } });
              } catch (err) {
                setError(err instanceof Error ? err.message : "Sipariş oluşturulamadı.");
              } finally {
                setSubmittingOrder(false);
              }
            }}
          >
            <h3 className="text-xs font-bold uppercase tracking-wider text-gray-500">
              Teslimat Bilgileri
            </h3>

            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                required
                maxLength={80}
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Şehir (ör. Konya)"
                className="h-9 w-full rounded-xl border border-gray-200 px-3 text-xs text-gray-900 outline-none focus:border-brand"
              />
              <input
                type="tel"
                required
                maxLength={30}
                pattern="^\+?[0-9\s\-\(\)]{10,20}$"
                title="Geçerli bir telefon numarası giriniz (ör. 0555 123 45 67)"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Telefon (05xx...)"
                className="h-9 w-full rounded-xl border border-gray-200 px-3 text-xs text-gray-900 outline-none focus:border-brand"
              />
            </div>

            <textarea
              required
              rows={2}
              maxLength={300}
              value={shippingAddress}
              onChange={(e) => setShippingAddress(e.target.value)}
              placeholder="Açık teslimat adresi..."
              className="w-full rounded-xl border border-gray-200 p-2.5 text-xs text-gray-900 outline-none focus:border-brand"
            />

            <input
              type="text"
              maxLength={300}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Sipariş notu (opsiyonel)"
              className="h-9 w-full rounded-xl border border-gray-200 px-3 text-xs text-gray-900 outline-none focus:border-brand"
            />

            <button
              type="submit"
              disabled={submittingOrder || isMutating}
              className="h-11 w-full rounded-xl bg-brand text-sm font-semibold text-white transition hover:bg-brand-hover disabled:opacity-60"
            >
              {submittingOrder ? "Sipariş Oluşturuluyor..." : "Siparişi Tamamla"}
            </button>
          </form>
        </aside>
      </div>
    </div>
  );
}

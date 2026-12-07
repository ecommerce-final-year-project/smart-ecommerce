import { useEffect, useState } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { ArrowRight, CheckCircle2, MapPin, Package, Phone, XCircle } from "lucide-react";
import { orderApi } from "../api/orderApi";
import { ProductImage } from "../components/ProductImage";
import { useAuth } from "../context/AuthContext";
import type { Order } from "../types/order";
import { buildProductPath, formatPrice } from "../utils/format";

const STATUS_BADGES: Record<string, { label: string; className: string }> = {
  Confirmed: {
    label: "Onaylandı",
    className: "border-emerald-200 bg-emerald-50 text-emerald-700",
  },
  Preparing: {
    label: "Hazırlanıyor",
    className: "border-sky-200 bg-sky-50 text-sky-700",
  },
  Shipped: {
    label: "Kargoda",
    className: "border-amber-200 bg-amber-50 text-amber-700",
  },
  Delivered: {
    label: "Teslim Edildi",
    className: "border-emerald-200 bg-emerald-50 text-emerald-800",
  },
  Cancelled: {
    label: "İptal Edildi",
    className: "border-red-200 bg-red-50 text-red-700",
  },
};

export function OrdersPage() {
  const { user, isLoading: authLoading } = useAuth();
  const location = useLocation();
  const createdOrderNumber = (location.state as { createdOrderNumber?: string } | null)?.createdOrderNumber;

  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    setLoading(true);
    setError(null);

    orderApi
      .getMyOrders(controller.signal)
      .then((data) => {
        setError(null);
        setOrders(data);
      })
      .catch((err) => {
        if ((err as Error).name !== "AbortError") {
          setError(err instanceof Error ? err.message : "Siparişler yüklenemedi.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      });

    return () => controller.abort();
  }, [user]);

  if (authLoading) {
    return (
      <div className="mx-auto max-w-[1320px] px-4 pt-8 sm:px-6">
        <div className="h-64 animate-pulse rounded-2xl border border-gray-200 bg-white p-6" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: "/orders" }} />;
  }

  const handleCancel = async (orderId: string) => {
    setError(null);
    setCancellingId(orderId);
    try {
      const updated = await orderApi.cancelOrder(orderId);
      setOrders((prev) => prev.map((o) => (o.id === orderId ? updated : o)));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sipariş iptal edilemedi.");
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <div className="mx-auto max-w-[1320px] px-4 pt-6 sm:px-6">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-gray-900 sm:text-2xl">Siparişlerim</h1>
          <p className="text-xs text-gray-500">Geçmiş ve aktif siparişlerinizi buradan takip edebilirsiniz</p>
        </div>
        <Link
          to="/products"
          className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-4 text-xs font-semibold text-gray-700 hover:border-brand hover:text-brand"
        >
          Alışverişe Devam Et
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {createdOrderNumber && (
        <div className="mb-5 flex items-center gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-3.5 text-sm font-medium text-emerald-900">
          <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
          <span>
            Siparişiniz başarıyla oluşturuldu! Sipariş numaranız:{" "}
            <strong className="font-bold">{createdOrderNumber}</strong>
          </span>
        </div>
      )}

      {error && (
        <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="space-y-4">
          {Array.from({ length: 2 }).map((_, i) => (
            <div key={i} className="h-44 animate-pulse rounded-2xl border border-gray-200 bg-white p-6" />
          ))}
        </div>
      ) : orders.length === 0 ? (
        <div className="rounded-2xl border border-gray-200 bg-white p-10 text-center shadow-xs">
          <span className="mx-auto mb-3 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-gray-100 text-gray-400">
            <Package className="h-6 w-6" />
          </span>
          <h2 className="text-base font-bold text-gray-900">Henüz Siparişiniz Bulunmuyor</h2>
          <p className="mt-1 text-xs text-gray-500">
            Beğendiğiniz ürünleri sepetinize ekleyip hemen ilk siparişinizi oluşturabilirsiniz.
          </p>
          <Link
            to="/products"
            className="mt-5 inline-flex h-10 items-center gap-2 rounded-xl bg-brand px-5 text-xs font-semibold text-white hover:bg-brand-hover"
          >
            Ürünleri Keşfet
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            const badge = STATUS_BADGES[order.status] ?? {
              label: order.status,
              className: "border-gray-200 bg-gray-50 text-gray-700",
            };

            return (
              <article
                key={order.id}
                className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-xs"
              >
                {/* Order Header */}
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-100 bg-gray-50/70 px-5 py-3.5">
                  <div className="flex flex-wrap items-center gap-5 text-xs">
                    <div>
                      <span className="block text-[11px] text-gray-500">Sipariş No</span>
                      <span className="font-bold text-gray-900">{order.orderNumber}</span>
                    </div>
                    <div>
                      <span className="block text-[11px] text-gray-500">Tarih</span>
                      <span className="font-semibold text-gray-800">
                        {new Date(order.createdAt).toLocaleString("tr-TR", {
                          dateStyle: "medium",
                          timeStyle: "short",
                        })}
                      </span>
                    </div>
                    <div>
                      <span className="block text-[11px] text-gray-500">Toplam</span>
                      <span className="font-bold text-brand-dark">{formatPrice(order.totalAmount)}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <span
                      className={`rounded-full border px-3 py-1 text-xs font-semibold ${badge.className}`}
                    >
                      {badge.label}
                    </span>
                    {order.status === "Confirmed" && (
                      <button
                        type="button"
                        disabled={cancellingId === order.id}
                        onClick={() => handleCancel(order.id)}
                        className="inline-flex h-8 items-center gap-1 rounded-lg border border-red-200 bg-white px-3 text-xs font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        {cancellingId === order.id ? "İptal ediliyor..." : "Siparişi İptal Et"}
                      </button>
                    )}
                  </div>
                </div>

                {/* Order Body: Items + Shipping Info */}
                <div className="grid grid-cols-1 gap-6 p-5 lg:grid-cols-[1fr_290px]">
                  <div className="divide-y divide-gray-100">
                    {order.items.map((item) => (
                      <div key={item.id} className="flex items-center gap-3.5 py-2.5 first:pt-0 last:pb-0">
                        <Link
                          to={buildProductPath(item.productId)}
                          className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg bg-gray-50 p-1.5"
                        >
                          <ProductImage
                            src={item.imageUrl}
                            alt={item.productName}
                            className="max-h-full max-w-full object-contain"
                          />
                        </Link>
                        <div className="min-w-0 flex-1">
                          {item.brand && (
                            <span className="block text-[11px] font-semibold uppercase text-brand-dark">
                              {item.brand}
                            </span>
                          )}
                          <Link
                            to={buildProductPath(item.productId)}
                            className="line-clamp-1 text-xs font-semibold text-gray-900 hover:text-brand sm:text-sm"
                          >
                            {item.productName}
                          </Link>
                          <p className="mt-0.5 text-xs text-gray-500">
                            {item.quantity} adet × {formatPrice(item.unitPrice)}
                          </p>
                        </div>
                        <span className="shrink-0 text-xs font-bold text-gray-900 sm:text-sm">
                          {formatPrice(item.lineTotal)}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="rounded-xl border border-gray-100 bg-gray-50 p-4 text-xs text-gray-600">
                    <p className="mb-2 font-bold text-gray-900">Teslimat Bilgileri</p>
                    <p className="flex items-start gap-1.5">
                      <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-gray-400" />
                      <span>
                        {order.shippingAddress} — <strong>{order.city}</strong>
                      </span>
                    </p>
                    <p className="mt-1.5 flex items-center gap-1.5">
                      <Phone className="h-3.5 w-3.5 shrink-0 text-gray-400" />
                      <span>{order.phone}</span>
                    </p>
                    {order.note && (
                      <p className="mt-2 border-t border-gray-200 pt-2 text-[11px] text-gray-500">
                        Not: {order.note}
                      </p>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

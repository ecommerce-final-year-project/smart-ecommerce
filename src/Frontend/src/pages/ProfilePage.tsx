import { Link, Navigate } from "react-router-dom";
import { LogOut, Mail, Package, Shield, User } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export function ProfilePage() {
  const { user, isLoading, logout } = useAuth();

  if (isLoading) {
    return (
      <div className="mx-auto max-w-xl px-4 pt-12">
        <div className="h-56 animate-pulse rounded-2xl border border-gray-200 bg-white p-6" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: "/profile" }} />;
  }

  return (
    <div className="mx-auto max-w-xl px-4 pt-10">
      <div className="rounded-2xl border border-gray-200 bg-white p-7 shadow-xs">
        <div className="flex items-center justify-between gap-4 border-b border-gray-100 pb-5">
          <div className="flex items-center gap-3.5">
            <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-soft text-brand">
              <User className="h-6 w-6" />
            </span>
            <div>
              <h1 className="text-lg font-bold text-gray-900">{user.fullName}</h1>
              <p className="text-xs text-gray-500">SmartShop Hesap Bilgileri</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              to="/orders"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 text-xs font-semibold text-gray-700 hover:border-brand hover:text-brand"
            >
              <Package className="h-3.5 w-3.5" />
              Siparişlerim
            </Link>
            <button
              type="button"
              onClick={logout}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-red-200 bg-red-50 px-3 text-xs font-semibold text-red-700 hover:bg-red-100"
            >
              <LogOut className="h-3.5 w-3.5" />
              Çıkış Yap
            </button>
          </div>
        </div>

        <dl className="mt-5 space-y-3 text-sm">
          <div className="flex items-center justify-between rounded-xl bg-gray-50 px-4 py-3">
            <dt className="flex items-center gap-2 text-xs font-medium text-gray-500">
              <Mail className="h-4 w-4 text-gray-400" />
              E-posta
            </dt>
            <dd className="font-semibold text-gray-900">{user.email}</dd>
          </div>

          <div className="flex items-center justify-between rounded-xl bg-gray-50 px-4 py-3">
            <dt className="flex items-center gap-2 text-xs font-medium text-gray-500">
              <Shield className="h-4 w-4 text-gray-400" />
              Rol
            </dt>
            <dd className="rounded-full bg-brand-soft px-2.5 py-0.5 text-xs font-semibold text-brand-dark">
              {user.role}
            </dd>
          </div>

          {user.createdAt && (
            <div className="flex items-center justify-between rounded-xl bg-gray-50 px-4 py-3">
              <dt className="text-xs font-medium text-gray-500">Kayıt Tarihi</dt>
              <dd className="text-xs font-semibold text-gray-800">
                {new Date(user.createdAt).toLocaleDateString("tr-TR")}
              </dd>
            </div>
          )}
        </dl>
      </div>
    </div>
  );
}

import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export function Footer() {
  const { user } = useAuth();

  return (
    <footer className="mt-14 border-t border-gray-200 bg-white">
      <div className="mx-auto flex max-w-[1320px] flex-col items-center justify-between gap-3 px-6 py-6 text-xs text-gray-500 sm:flex-row">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-brand text-[11px] font-bold text-white">
            S
          </span>
          <span className="font-semibold text-gray-700">SmartShop</span>
          <span>— Mikroservis Tabanlı Akıllı E-Ticaret Platformu</span>
        </div>

        <div className="flex items-center gap-4">
          <Link to="/products" className="hover:text-brand">
            Katalog
          </Link>
          {user ? (
            <>
              <Link to="/orders" className="hover:text-brand">
                Siparişlerim
              </Link>
              <Link to="/profile" className="hover:text-brand">
                Profilim
              </Link>
            </>
          ) : (
            <Link to="/login" className="hover:text-brand">
              Giriş Yap
            </Link>
          )}
          <span>Konya Teknik Üniversitesi • 2026</span>
        </div>
      </div>
    </footer>
  );
}

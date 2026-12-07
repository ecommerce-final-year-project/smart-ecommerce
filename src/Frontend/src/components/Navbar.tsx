import { Fragment, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { ChevronDown, LogOut, Menu, Search, ShoppingCart, User, X } from "lucide-react";
import { catalogApi } from "../api/catalogApi";
import { CATEGORY_GROUPS, getCategoryLabel } from "../data/categoryGroups";
import { useAuth } from "../context/AuthContext";
import type { CategoryCount } from "../types/catalog";

export function Navbar() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user, logout } = useAuth();

  const [searchTerm, setSearchTerm] = useState(searchParams.get("search") ?? "");
  const [categories, setCategories] = useState<CategoryCount[]>([]);
  const [activeGroupId, setActiveGroupId] = useState<string | null>(null);
  const [accountOpen, setAccountOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [cartNotice, setCartNotice] = useState(false);

  const headerRef = useRef<HTMLElement>(null);
  const openTimerRef = useRef<number | null>(null);
  const closeTimerRef = useRef<number | null>(null);

  const clearHoverTimers = () => {
    if (openTimerRef.current !== null) {
      window.clearTimeout(openTimerRef.current);
      openTimerRef.current = null;
    }
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  useEffect(() => {
    return () => clearHoverTimers();
  }, []);

  useEffect(() => {
    setSearchTerm(searchParams.get("search") ?? "");
  }, [searchParams]);

  useEffect(() => {
    const controller = new AbortController();
    catalogApi
      .getCategories(controller.signal)
      .then(setCategories)
      .catch(() => {
        // Kategori sayıları yüklenemese bile menü statik grup eşlemesiyle çalışmaya devam eder
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setAccountOpen(false);
        setActiveGroupId(null);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const countBySlug = useMemo(() => {
    const map = new Map<string, number>();
    for (const c of categories) {
      map.set(c.category, c.productCount);
    }
    return map;
  }, [categories]);

  const scheduleOpenGroup = (groupId: string) => {
    clearHoverTimers();
    if (accountOpen || cartNotice) {
      return;
    }
    const delay = activeGroupId ? 120 : 220;
    openTimerRef.current = window.setTimeout(() => {
      setActiveGroupId(groupId);
      openTimerRef.current = null;
    }, delay);
  };

  const scheduleCloseGroup = () => {
    clearHoverTimers();
    closeTimerRef.current = window.setTimeout(() => {
      setActiveGroupId(null);
      closeTimerRef.current = null;
    }, 140);
  };

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = searchTerm.trim();
    clearHoverTimers();
    setActiveGroupId(null);
    if (trimmed) {
      navigate(`/products?search=${encodeURIComponent(trimmed)}`);
    } else {
      navigate("/products");
    }
  };

  return (
    <header
      ref={headerRef}
      onMouseLeave={scheduleCloseGroup}
      className="sticky top-0 z-40 bg-white shadow-xs"
    >
      {/* Top Row: Brand + Search + Account & Cart */}
      <div className="relative z-50 mx-auto flex max-w-[1320px] items-center gap-4 px-4 py-3 sm:px-6">
        <button
          type="button"
          onClick={() => setMobileMenuOpen((prev) => !prev)}
          aria-label="Kategorileri aç"
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-gray-200 text-gray-700 hover:bg-gray-50 lg:hidden"
        >
          {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>

        <Link to="/" className="flex shrink-0 items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand text-base font-extrabold text-white">
            S
          </span>
          <div className="leading-tight">
            <span className="block text-lg font-extrabold tracking-tight text-brand">SmartShop</span>
            <span className="hidden text-[11px] font-medium text-gray-500 sm:block">Akıllı E-Ticaret</span>
          </div>
        </Link>

        {/* Centered Search Bar */}
        <form onSubmit={handleSearchSubmit} className="mx-auto hidden flex-1 max-w-xl md:block">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Ürün, kategori veya marka ara"
              className="h-11 w-full rounded-xl border-2 border-brand/50 bg-white pr-24 pl-10 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-brand"
            />
            <button
              type="submit"
              className="absolute top-1.5 right-1.5 h-8 rounded-lg bg-brand px-4 text-xs font-semibold text-white transition hover:bg-brand-hover"
            >
              Ara
            </button>
          </div>
        </form>

        {/* Account & Cart Actions */}
        <div className="ml-auto flex shrink-0 items-center gap-2.5 md:ml-0">
          {/* Account Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setAccountOpen((prev) => !prev);
                setActiveGroupId(null);
                setCartNotice(false);
              }}
              className="flex h-11 items-center gap-2 rounded-xl border border-gray-300 bg-white px-3 text-left transition hover:border-gray-400 hover:bg-gray-50"
            >
              <User className="h-4 w-4 text-gray-600" />
              <div className="hidden leading-tight sm:block">
                <span className="block text-xs font-semibold text-gray-900">
                  {user ? "Hesabım" : "Giriş Yap"}
                </span>
                <span className="block max-w-[105px] truncate text-[11px] text-gray-500">
                  {user ? user.fullName : "veya Üye Ol"}
                </span>
              </div>
              <ChevronDown className="h-4 w-4 text-gray-500" />
            </button>

            {accountOpen && (
              <div className="absolute right-0 z-50 mt-2 w-52 rounded-xl border border-gray-200 bg-white p-1.5 shadow-lg">
                {user ? (
                  <>
                    <div className="border-b border-gray-100 px-3 py-2">
                      <p className="truncate text-xs font-semibold text-gray-900">{user.fullName}</p>
                      <p className="truncate text-[11px] text-gray-500">{user.email}</p>
                    </div>
                    <Link
                      to="/profile"
                      onClick={() => setAccountOpen(false)}
                      className="mt-1 flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-gray-700 hover:bg-brand-soft hover:text-brand-dark"
                    >
                      <User className="h-3.5 w-3.5" />
                      Profilim
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        logout();
                        setAccountOpen(false);
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium text-red-600 hover:bg-red-50"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      Çıkış Yap
                    </button>
                  </>
                ) : (
                  <>
                    <Link
                      to="/login"
                      onClick={() => setAccountOpen(false)}
                      className="block rounded-lg bg-brand px-3 py-2 text-center text-xs font-semibold text-white hover:bg-brand-hover"
                    >
                      Giriş Yap
                    </Link>
                    <Link
                      to="/register"
                      onClick={() => setAccountOpen(false)}
                      className="mt-1 block rounded-lg border border-gray-200 px-3 py-2 text-center text-xs font-semibold text-gray-700 hover:bg-gray-50"
                    >
                      Üye Ol
                    </Link>
                  </>
                )}
              </div>
            )}
          </div>

          {/* Cart Button */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setCartNotice((prev) => !prev);
                setActiveGroupId(null);
                setAccountOpen(false);
              }}
              className="flex h-11 items-center gap-2 rounded-xl bg-gray-600 px-3.5 text-sm font-semibold text-white transition hover:bg-gray-700"
            >
              <div className="relative">
                <ShoppingCart className="h-4 w-4" />
                <span className="absolute -top-2 -right-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-brand px-1 text-[10px] font-bold text-white">
                  0
                </span>
              </div>
              <span className="hidden sm:inline">Sepetim</span>
            </button>

            {cartNotice && (
              <div className="absolute right-0 z-50 mt-2 w-64 rounded-xl border border-gray-200 bg-white p-3 text-xs text-gray-600 shadow-lg">
                <p className="font-semibold text-gray-900">Sepet Servisi Hazırlanıyor</p>
                <p className="mt-1">
                  Redis tabanlı dinamik sepet (BasketService) bir sonraki aşamada bağlanacak.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Search Bar */}
      <form onSubmit={handleSearchSubmit} className="px-4 pb-3 md:hidden">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Ürün, kategori veya marka ara"
            className="h-10 w-full rounded-xl border-2 border-brand/50 bg-white pr-16 pl-9 text-sm text-gray-900 outline-none focus:border-brand"
          />
          <button
            type="submit"
            className="absolute top-1.5 right-1.5 h-7 rounded-lg bg-brand px-3 text-xs font-semibold text-white"
          >
            Ara
          </button>
        </div>
      </form>

      {/* Subtle Brand Accent Divider Line */}
      <div className="h-[3px] w-full bg-gradient-to-r from-brand via-sky-500 to-brand-dark" />

      {/* Desktop 7-Group Category Navigation (Hepsiburada Style) */}
      <div
        onMouseLeave={scheduleCloseGroup}
        className="relative z-30 hidden border-b border-gray-200 bg-gray-50/90 lg:block"
      >
        <nav aria-label="Ana Kategoriler" className="mx-auto flex max-w-[1320px] items-center justify-between px-6">
          {CATEGORY_GROUPS.map((group, index) => {
            const isActive = activeGroupId === group.id;
            const isCompact = group.slugs.length <= 6;
            const alignClass =
              index <= 2 ? "left-0" : index === 3 ? "left-1/2 -translate-x-1/2" : "right-0";

            return (
              <Fragment key={group.id}>
                {index > 0 && <span className="h-6 w-px shrink-0 bg-gray-200" aria-hidden="true" />}
                <div
                  className="relative flex-1"
                  onMouseEnter={() => scheduleOpenGroup(group.id)}
                >
                  <button
                    type="button"
                    onClick={() => {
                      clearHoverTimers();
                      setAccountOpen(false);
                      setCartNotice(false);
                      setActiveGroupId((prev) => (prev === group.id ? null : group.id));
                    }}
                    className={`w-full whitespace-pre-line py-2.5 px-2 text-center text-[12.5px] font-semibold leading-tight transition ${
                      isActive ? "bg-white text-brand" : "text-gray-700 hover:bg-white hover:text-brand"
                    }`}
                  >
                    {group.shortLabel}
                  </button>

                  {isActive && (
                    <div
                      onMouseEnter={() => {
                        if (closeTimerRef.current !== null) {
                          window.clearTimeout(closeTimerRef.current);
                          closeTimerRef.current = null;
                        }
                      }}
                      className={`absolute top-full z-40 rounded-b-xl border border-t-0 border-gray-200 bg-white p-4 shadow-xl ${
                        isCompact ? "w-72" : "w-[480px]"
                      } ${alignClass}`}
                    >
                      <div className="mb-2.5 flex items-center justify-between border-b border-gray-100 pb-2">
                        <h3 className="text-xs font-bold text-gray-900">{group.label}</h3>
                        <Link
                          to="/products"
                          onClick={() => {
                            clearHoverTimers();
                            setActiveGroupId(null);
                          }}
                          className="text-[11px] font-semibold text-brand hover:underline"
                        >
                          Tüm Kataloğu Gör →
                        </Link>
                      </div>
                      <div className={`grid gap-1 ${isCompact ? "grid-cols-1" : "grid-cols-2"}`}>
                        {group.slugs.map((slug) => {
                          const count = countBySlug.get(slug);
                          return (
                            <Link
                              key={slug}
                              to={`/products?category=${encodeURIComponent(slug)}`}
                              onClick={() => {
                                clearHoverTimers();
                                setActiveGroupId(null);
                              }}
                              className="flex items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-medium text-gray-700 transition hover:bg-brand-soft hover:text-brand-dark"
                            >
                              <span className="truncate">{getCategoryLabel(slug)}</span>
                              {count !== undefined && (
                                <span className="ml-2 shrink-0 text-[11px] text-gray-400">{count}</span>
                              )}
                            </Link>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </Fragment>
            );
          })}
        </nav>
      </div>

      {/* Mobile Category Drawer */}
      {mobileMenuOpen && (
        <div className="max-h-[70vh] overflow-y-auto border-b border-gray-200 bg-white px-4 py-3 lg:hidden">
          <div className="space-y-3">
            {CATEGORY_GROUPS.map((group) => (
              <div key={group.id}>
                <p className="mb-1.5 text-xs font-bold text-gray-900">{group.label}</p>
                <div className="flex flex-wrap gap-1.5">
                  {group.slugs.map((slug) => (
                    <Link
                      key={slug}
                      to={`/products?category=${encodeURIComponent(slug)}`}
                      onClick={() => setMobileMenuOpen(false)}
                      className="rounded-full border border-gray-200 bg-gray-50 px-2.5 py-1 text-xs text-gray-700 hover:border-brand hover:text-brand"
                    >
                      {getCategoryLabel(slug)}
                    </Link>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </header>
  );
}

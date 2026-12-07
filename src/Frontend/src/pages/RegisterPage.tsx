import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Eye, EyeOff, UserPlus } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      await register({ fullName, email, password });
      navigate("/", { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Kayıt olurken bir hata oluştu.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 pt-12">
      <div className="rounded-2xl border border-gray-200 bg-white p-7 shadow-xs">
        <div className="mb-6 text-center">
          <span className="mx-auto mb-3 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-brand-soft text-brand">
            <UserPlus className="h-5 w-5" />
          </span>
          <h1 className="text-xl font-bold text-gray-900">Yeni Hesap Oluştur</h1>
          <p className="mt-1 text-xs text-gray-500">
            SmartShop dünyasına katılın
          </p>
        </div>

        {error && (
          <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="fullName" className="mb-1 block text-xs font-semibold text-gray-700">
              Ad Soyad
            </label>
            <input
              id="fullName"
              type="text"
              required
              maxLength={100}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Adınız Soyadınız"
              className="h-10 w-full rounded-xl border border-gray-200 px-3 text-sm text-gray-900 outline-none focus:border-brand"
            />
          </div>

          <div>
            <label htmlFor="reg-email" className="mb-1 block text-xs font-semibold text-gray-700">
              E-posta Adresi
            </label>
            <input
              id="reg-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="ornek@mail.com"
              className="h-10 w-full rounded-xl border border-gray-200 px-3 text-sm text-gray-900 outline-none focus:border-brand"
            />
          </div>

          <div>
            <label htmlFor="reg-password" className="mb-1 block text-xs font-semibold text-gray-700">
              Şifre (en az 6 karakter)
            </label>
            <div className="relative">
              <input
                id="reg-password"
                type={showPassword ? "text" : "password"}
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="h-10 w-full rounded-xl border border-gray-200 pr-10 pl-3 text-sm text-gray-900 outline-none focus:border-brand"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Şifreyi gizle" : "Şifreyi göster"}
                className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-md p-1 text-gray-400 transition hover:text-gray-700"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="h-10 w-full rounded-xl bg-brand text-sm font-semibold text-white transition hover:bg-brand-hover disabled:opacity-60"
          >
            {submitting ? "Hesap oluşturuluyor..." : "Üye Ol"}
          </button>
        </form>

        <p className="mt-5 text-center text-xs text-gray-500">
          Zaten hesabınız var mı?{" "}
          <Link to="/login" className="font-semibold text-brand hover:underline">
            Giriş Yapın
          </Link>
        </p>
      </div>
    </div>
  );
}

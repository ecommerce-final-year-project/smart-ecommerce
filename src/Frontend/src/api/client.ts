const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || "http://localhost:5000").replace(/\/+$/, "");

export const TOKEN_STORAGE_KEY = "smart_ecom_token";
export const USER_STORAGE_KEY = "smart_ecom_user";
export const UNAUTHORIZED_EVENT = "smart-ecom:unauthorized";

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

function extractErrorMessage(payload: unknown, fallbackStatus: number): string {
  if (payload && typeof payload === "object") {
    const obj = payload as Record<string, unknown>;

    if (typeof obj.message === "string" && obj.message.trim()) {
      return obj.message;
    }

    if (obj.errors && typeof obj.errors === "object") {
      const messages = Object.values(obj.errors as Record<string, unknown>)
        .flatMap((v) => (Array.isArray(v) ? v : [v]))
        .filter((v): v is string => typeof v === "string" && v.trim().length > 0);
      if (messages.length > 0) {
        return messages.join(" ");
      }
    }

    if (typeof obj.title === "string" && obj.title.trim()) {
      return obj.title;
    }
  }

  if (fallbackStatus === 401) {
    return "Oturumunuz geçersiz veya süresi dolmuş. Lütfen tekrar giriş yapın.";
  }

  return `Sunucu hatası oluştu (HTTP ${fallbackStatus}).`;
}

export async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem(TOKEN_STORAGE_KEY);
  const headers = new Headers(options.headers);

  if (options.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const sentAuthToken = Boolean(token && !headers.has("Authorization"));
  if (sentAuthToken && token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers,
    });
  } catch (err) {
    if ((err instanceof DOMException || err instanceof Error) && err.name === "AbortError") {
      throw err;
    }
    throw new ApiError(
      0,
      "API Gateway sunucusuna bağlanılamadı. Servislerin çalıştığından emin olun (http://localhost:5000)."
    );
  }

  const contentType = response.headers.get("content-type") ?? "";
  const isJson = contentType.includes("application/json");
  const payload = isJson ? await response.json().catch(() => null) : null;

  if (!response.ok) {
    const isAuthEndpoint =
      path.startsWith("/api/auth/login") || path.startsWith("/api/auth/register");

    if (response.status === 401 && sentAuthToken && !isAuthEndpoint) {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
      localStorage.removeItem(USER_STORAGE_KEY);
      window.dispatchEvent(new CustomEvent(UNAUTHORIZED_EVENT));
    }

    throw new ApiError(response.status, extractErrorMessage(payload, response.status));
  }

  return payload as T;
}

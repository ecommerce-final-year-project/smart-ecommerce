import { apiFetch } from "./client";
import type { AuthResponse, LoginRequest, RegisterRequest, UserProfile } from "../types/auth";

export const authApi = {
  register(data: RegisterRequest): Promise<AuthResponse> {
    return apiFetch<AuthResponse>("/api/auth/register", {
      method: "POST",
      body: JSON.stringify(data),
    });
  },

  login(data: LoginRequest): Promise<AuthResponse> {
    return apiFetch<AuthResponse>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify(data),
    });
  },

  getMe(): Promise<UserProfile> {
    return apiFetch<UserProfile>("/api/auth/me");
  },
};

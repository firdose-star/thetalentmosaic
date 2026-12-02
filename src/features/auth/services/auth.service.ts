/**
 * Auth API calls. Plain async functions — no React, no hooks, no toasts.
 * That keeps them unit-testable and callable from a Server Component or a script.
 */
import { api } from "@/lib/api/client";
import { ENDPOINTS } from "@/lib/api/endpoints";
import type { AuthSession, CurrentUser } from "@/types/models";
import type { ChangePasswordInput, LoginInput, SetupPasswordInput } from "../schemas";

export const authService = {
  /** The server also sets the httpOnly refresh cookie on this response. */
  login: (input: LoginInput) =>
    api.post<AuthSession>(ENDPOINTS.auth.login, input, { skipAuth: true }),

  logout: () => api.post<void>(ENDPOINTS.auth.logout),

  me: () => api.get<CurrentUser>(ENDPOINTS.auth.me),

  /** Who a setup / reset link belongs to — 404 when it has expired or been used. */
  checkSetupLink: (token: string) =>
    api.get<{ name: string; email: string; hasPassword: boolean }>(
      `${ENDPOINTS.auth.setupPassword}?token=${encodeURIComponent(token)}`,
      { skipAuth: true },
    ),

  /** Sets the password and signs this browser in. */
  setupPassword: (input: SetupPasswordInput) =>
    api.post<AuthSession>(ENDPOINTS.auth.setupPassword, input, { skipAuth: true }),

  /** Signs every other session out; this browser gets a fresh one. */
  changePassword: (input: ChangePasswordInput) =>
    api.post<AuthSession>(ENDPOINTS.auth.changePassword, input),
};

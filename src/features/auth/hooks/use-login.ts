"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { useRouter, useSearchParams } from "next/navigation";

import { useAuth } from "@/hooks/use-auth";
import { REDIRECT_PARAM, ROLE_HOME, ROUTES } from "@/lib/constants";
import { notify } from "@/lib/toast";
import { authService } from "../services/auth.service";
import type { ChangePasswordInput, LoginInput, SetupPasswordInput } from "../schemas";

/**
 * Log in, then route the user to the right place.
 *
 * The mutation delegates to `AuthContext.login` (not the service directly) so the
 * token lands in the store and the context holds the user. Redirect target:
 * the `?next=` param if present, otherwise the role's home from `ROLE_HOME`.
 */
export function useLogin() {
  const { login } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();

  return useMutation({
    mutationKey: ["auth", "login"],
    mutationFn: (input: LoginInput) => login(input),
    onSuccess: (user) => {
      const requested = searchParams.get(REDIRECT_PARAM);
      const destination =
        requested && requested.startsWith("/") && !requested.startsWith("//") // never trust an absolute URL from the query string
          ? requested
          : ROLE_HOME[user.role];

      notify.success(`Welcome back, ${user.name.split(" ")[0]}`);
      router.replace(destination);
      router.refresh(); // re-run Server Components now that a session exists
    },
    // Errors are handled at the call site so the form can map them onto fields.
  });
}

export function useLogout() {
  const { logout } = useAuth();
  const router = useRouter();

  return useMutation({
    mutationKey: ["auth", "logout"],
    mutationFn: logout,
    onSuccess: () => {
      router.replace(ROUTES.login);
      router.refresh();
    },
    onError: (error) => notify.fromError(error, "Could not sign you out"),
  });
}

/** Who a setup link belongs to. Not retried: an expired link stays expired. */
export function useSetupLink(token: string) {
  return useQuery({
    queryKey: ["auth", "setup-link", token],
    queryFn: () => authService.checkSetupLink(token),
    enabled: token.length > 0,
    retry: false,
  });
}

/** Set a password from a setup / reset link, then go straight in. */
export function useSetupPassword() {
  const { startSession } = useAuth();
  const router = useRouter();
  return useMutation({
    mutationKey: ["auth", "setup-password"],
    mutationFn: (input: SetupPasswordInput) => authService.setupPassword(input),
    onSuccess: (session) => {
      startSession(session);
      notify.success(`You're in, ${session.user.name.split(" ")[0]}`);
      router.replace(ROLE_HOME[session.user.role]);
    },
  });
}

export function useChangePassword() {
  const { startSession } = useAuth();
  return useMutation({
    mutationKey: ["auth", "change-password"],
    mutationFn: (input: ChangePasswordInput) => authService.changePassword(input),
    onSuccess: (session) => {
      startSession(session);
      notify.success("Password changed", { description: "You've been signed out everywhere else." });
    },
  });
}

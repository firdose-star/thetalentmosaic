/**
 * Public surface of the auth slice. Other code imports ONLY from here:
 *   import { LoginForm, useLogout } from '@/features/auth'
 *
 * Reaching past this barrel (`@/features/auth/services/...`) is a lint-worthy
 * smell — it couples callers to internals you should be free to refactor.
 */
export { ChangePasswordForm } from "./components/change-password-form";
export { LoginForm } from "./components/login-form";
export { SetupPasswordForm } from "./components/setup-password-form";
export { useChangePassword, useLogin, useLogout, useSetupPassword } from "./hooks/use-login";
export {
  accountBulkSchema,
  accountCreateSchema,
  accountPatchSchema,
  changePasswordSchema,
  loginSchema,
  setupPasswordSchema,
  type AccountBulkInput,
  type AccountCreateInput,
  type AccountPatchInput,
  type ChangePasswordInput,
  type LoginInput,
  type SetupPasswordInput,
} from "./schemas";
export type { LoginFormState, PasswordStrength } from "./types";

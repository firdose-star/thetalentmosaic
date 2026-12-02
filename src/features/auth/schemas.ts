/**
 * Zod schemas for the auth slice — used by the forms (via the RHF resolver)
 * and again by the Route Handlers, so the browser and the server agree.
 */
import { z } from "zod";

/** Long enough to resist guessing; no composition rules (they make passwords worse). */
const newPassword = z
  .string()
  .min(10, "Use at least 10 characters")
  .max(200, "That's too long");

export const loginSchema = z.object({
  email: z.email("Enter a valid email address"),
  password: z.string().min(1, "Enter your password").max(200),
});

/** First sign-in, or a reset: the one-time link's token plus the new password. */
export const setupPasswordSchema = z
  .object({
    token: z.string().min(20).max(100),
    password: newPassword,
    confirmPassword: z.string(),
  })
  .refine((v) => v.password === v.confirmPassword, { message: "The passwords don't match", path: ["confirmPassword"] });

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Enter your current password").max(200),
    newPassword,
    confirmPassword: z.string(),
  })
  .refine((v) => v.newPassword === v.confirmPassword, { message: "The passwords don't match", path: ["confirmPassword"] })
  .refine((v) => v.newPassword !== v.currentPassword, { message: "Pick a different password", path: ["newPassword"] });

export const ACCOUNT_ROLES = ["admin", "member"] as const;

/** Admin: give someone an account. */
export const accountCreateSchema = z.object({
  email: z.email("Enter a valid email address"),
  name: z.string().trim().min(1, "Their name").max(200),
  role: z.enum(ACCOUNT_ROLES),
  memberId: z.string().max(200).optional(),
});

/** Admin: accounts for many community members at once (no links are sent). */
export const accountBulkSchema = z.object({
  accounts: z.array(accountCreateSchema.omit({ role: true })).min(1).max(1000),
});

/** Admin: change someone's role, switch the account off or on, or set a password for them. */
export const accountPatchSchema = z
  .object({
    role: z.enum(ACCOUNT_ROLES).optional(),
    status: z.enum(["active", "disabled"]).optional(),
    password: newPassword.optional(),
  })
  .refine((v) => v.role || v.status || v.password, { message: "Nothing to change" });

export type LoginInput = z.infer<typeof loginSchema>;
export type SetupPasswordInput = z.infer<typeof setupPasswordSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
export type AccountCreateInput = z.infer<typeof accountCreateSchema>;
export type AccountBulkInput = z.infer<typeof accountBulkSchema>;
export type AccountPatchInput = z.infer<typeof accountPatchSchema>;

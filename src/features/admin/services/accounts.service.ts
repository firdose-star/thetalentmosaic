/**
 * Sign-in accounts — Admin → User Access. Every call is checked on the
 * server (admins only); passwords are never sent back, and a setup link is
 * returned only at the moment it is made.
 */
import { api } from "@/lib/api/client";
import { ENDPOINTS } from "@/lib/api/endpoints";
import type { AccountBulkInput, AccountCreateInput, AccountPatchInput } from "@/features/auth";
import type { Account, SetupLink } from "@/types/accounts";

export const accountsService = {
  list: () => api.get<Account[]>(ENDPOINTS.accounts.root),

  /** Creates the account and its first setup link. */
  create: (input: AccountCreateInput) => api.post<{ account: Account } & SetupLink>(ENDPOINTS.accounts.root, input),

  /** Member accounts for many people at once; no links are made. */
  bulk: (input: AccountBulkInput) => api.post<{ created: number; skipped: number }>(ENDPOINTS.accounts.bulk, input),

  update: ({ id, patch }: { id: string; patch: AccountPatchInput }) => api.patch<Account>(ENDPOINTS.accounts.detail(id), patch),

  /** A new one-time link to set or reset the password (the old one stops working). */
  setupLink: (id: string) => api.post<SetupLink>(ENDPOINTS.accounts.setupLink(id)),
};

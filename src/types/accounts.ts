/**
 * Sign-in accounts as admins see them (Admin → User Access). Passwords and
 * link tokens never leave the server; a setup link is shown once, when made.
 */
export type AccountRole = "admin" | "member";
export type AccountStatus = "invited" | "active" | "disabled";

export interface Account {
  id: string;
  email: string;
  name: string;
  role: AccountRole;
  status: AccountStatus;
  memberId?: string;
  lastLoginAt: string | null;
  /** When the current setup / reset link stops working; null when there isn't one. */
  setupLinkExpiresAt: string | null;
  createdAt: string;
}

export interface SetupLink {
  setupUrl: string;
  expiresAt: string;
}

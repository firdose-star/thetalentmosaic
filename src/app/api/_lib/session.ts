/**
 * Who is calling a Route Handler. SERVER ONLY.
 *
 * The browser sends its 15-minute access token as `Authorization: Bearer …`.
 * A valid signature is necessary but not sufficient: the user is re-read from
 * MongoDB on every call, so a disabled account, or a role an admin just
 * changed, takes effect on the very next request — not when the token expires.
 *
 * This — not the sidebar, not a RoleGuard — is the authorization boundary.
 */
import "server-only";

import { verifyAccessToken } from "@/lib/auth/server/jwt";
import { findUserById, type AccountRole } from "@/lib/db/mongodb/users.repository";

export interface Caller {
  id: string;
  role: AccountRole;
  name: string;
  email: string;
  /** Always true now — kept so callers can say what they mean. */
  authenticated: true;
}

export async function getCaller(request: Request): Promise<Caller | null> {
  const header = request.headers.get("authorization");
  const token = header?.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return null;
  const userId = await verifyAccessToken(token);
  if (!userId) return null;
  const user = await findUserById(userId);
  if (!user || user.status !== "active") return null;
  return { id: user._id.toHexString(), role: user.role, name: user.name, email: user.email, authenticated: true };
}

export const isAdmin = (caller: Caller | null): caller is Caller => caller?.role === "admin";
/** Any signed-in user. */
export const isMember = (caller: Caller | null): caller is Caller => caller !== null;

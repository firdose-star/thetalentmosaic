/**
 * Admin account helpers: the account shape admins see, and one-time setup
 * links. SERVER ONLY.
 */
import "server-only";

import type { WithId } from "mongodb";

import { hashToken, newToken } from "@/lib/auth/server/crypto";
import { updateUser, type UserDoc } from "@/lib/db/mongodb/users.repository";
import type { Account } from "@/types/accounts";

export const SETUP_LINK_DAYS = 7;

export function toAccount(user: WithId<Omit<UserDoc, "passwordHash" | "setupTokenHash">> & Partial<UserDoc>): Account {
  return {
    id: user._id.toHexString(),
    email: user.email,
    name: user.name,
    role: user.role,
    status: user.status,
    memberId: user.memberId,
    lastLoginAt: user.lastLoginAt?.toISOString() ?? null,
    setupLinkExpiresAt: user.setupTokenExpiresAt && user.setupTokenExpiresAt > new Date() ? user.setupTokenExpiresAt.toISOString() : null,
    createdAt: user.createdAt.toISOString(),
  };
}

/** A fresh one-time link (the previous one stops working). Shared by hand — no email is sent. */
export async function issueSetupLink(user: { _id: WithId<UserDoc>["_id"] }, request: Request) {
  const token = newToken();
  const expiresAt = new Date(Date.now() + SETUP_LINK_DAYS * 864e5);
  await updateUser(user._id, { setupTokenHash: hashToken(token), setupTokenExpiresAt: expiresAt });
  return { setupUrl: `${new URL(request.url).origin}/setup-password?token=${token}`, expiresAt: expiresAt.toISOString() };
}

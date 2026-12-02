/**
 * Access tokens: short-lived (15 min) HS256 JWTs signed with AUTH_JWT_SECRET.
 * They live only in browser memory; the long-lived credential is the httpOnly
 * refresh cookie. SERVER ONLY.
 *
 * A valid signature is not the whole check — `getCaller` also re-reads the
 * user, so a disabled account or a changed role takes effect immediately.
 */
import "server-only";

import { SignJWT, jwtVerify } from "jose";

import { getServerEnv } from "@/lib/config/env";
import type { Role } from "@/types/enums";

export const ACCESS_TOKEN_SECONDS = 15 * 60;
const ISSUER = "the-talent-mosaic";

function secret() {
  const value = getServerEnv().AUTH_JWT_SECRET;
  if (!value) throw new AuthNotConfiguredError();
  return new TextEncoder().encode(value);
}

export class AuthNotConfiguredError extends Error {
  constructor() {
    super("AUTH_JWT_SECRET is not set — sign-in is unavailable.");
  }
}

export async function signAccessToken(user: { id: string; role: Role }) {
  return new SignJWT({ role: user.role })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(user.id)
    .setIssuer(ISSUER)
    .setIssuedAt()
    .setExpirationTime(`${ACCESS_TOKEN_SECONDS}s`)
    .sign(secret());
}

/** The user id in a valid, unexpired token — or null. */
export async function verifyAccessToken(token: string): Promise<string | null> {
  try {
    const { payload } = await jwtVerify(token, secret(), { issuer: ISSUER, algorithms: ["HS256"] });
    return typeof payload.sub === "string" ? payload.sub : null;
  } catch (error) {
    if (error instanceof AuthNotConfiguredError) throw error;
    return null;
  }
}

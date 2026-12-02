/**
 * Shared pieces of the auth Route Handlers: issuing a session (access token +
 * refresh cookie), the cookie itself, and the user shape the client sees.
 * SERVER ONLY.
 */
import "server-only";

import type { WithId } from "mongodb";
import { NextResponse } from "next/server";

import { hashToken, newToken } from "@/lib/auth/server/crypto";
import { ACCESS_TOKEN_SECONDS, AuthNotConfiguredError, signAccessToken } from "@/lib/auth/server/jwt";
import { getServerEnv, isProduction } from "@/lib/config/env";
import { logger } from "@/lib/logger";
import { SESSION_DAYS, createSession, updateUser, type UserDoc } from "@/lib/db/mongodb/users.repository";
import { API_ERROR_CODES } from "@/types/api";
import type { AuthSession, CurrentUser } from "@/types/models";

import { fail } from "./api-response";

export const cookieName = () => getServerEnv().SESSION_COOKIE_NAME;

/** What the browser learns about a user — never hashes or tokens. */
export function toCurrentUser(user: WithId<UserDoc> | UserDoc): CurrentUser {
  return {
    id: user._id.toHexString(),
    email: user.email,
    name: user.name,
    role: user.role,
    status: user.status === "disabled" ? "suspended" : user.status === "invited" ? "invited" : "active",
    lastLoginAt: user.lastLoginAt?.toISOString() ?? null,
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString(),
  };
}

/**
 * httpOnly (no script can read it), Secure on HTTPS, SameSite=Lax, path "/"
 * so `proxy.ts` can see that a session exists on page navigations.
 */
export function setRefreshCookie(response: NextResponse, token: string) {
  response.cookies.set(cookieName(), token, {
    httpOnly: true,
    secure: isProduction,
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_DAYS * 86_400,
  });
  return response;
}

export function clearRefreshCookie(response: NextResponse) {
  response.cookies.set(cookieName(), "", { httpOnly: true, secure: isProduction, sameSite: "lax", path: "/", maxAge: 0 });
  return response;
}

/** Sign a user in: new session, access token in the body, refresh token in the cookie. */
export async function startSession(user: WithId<UserDoc>, request: Request) {
  const refresh = newToken();
  await createSession(user._id, hashToken(refresh), request.headers.get("user-agent") ?? undefined);
  const now = new Date();
  const updated = await updateUser(user._id, { lastLoginAt: now, failedLogins: 0 }, ["lockedUntil"]);
  const session: AuthSession = {
    accessToken: await signAccessToken({ id: user._id.toHexString(), role: user.role }),
    expiresIn: ACCESS_TOKEN_SECONDS,
    user: toCurrentUser(updated ?? user),
  };
  return setRefreshCookie(NextResponse.json({ data: session }), refresh);
}

/** The database or the secret isn't set up — one stable message, details in the log. */
export function authUnavailable(error: unknown) {
  logger.error("[auth] unavailable", error);
  const message =
    error instanceof AuthNotConfiguredError
      ? "Sign-in isn't set up on this server yet (AUTH_JWT_SECRET)."
      : "Sign-in is unavailable right now. Try again in a minute.";
  return fail(503, API_ERROR_CODES.unknown, message);
}

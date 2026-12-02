/**
 * POST /api/auth/refresh — the silent refresh. Trades the httpOnly refresh
 * cookie for a new 15-minute access token, and rotates the cookie (the old one
 * stops working at once, so a stolen copy is only good until the next refresh).
 */
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { fail } from "@/app/api/_lib/api-response";
import { authUnavailable, clearRefreshCookie, cookieName, setRefreshCookie } from "@/app/api/_lib/auth";
import { hashToken, newToken } from "@/lib/auth/server/crypto";
import { ACCESS_TOKEN_SECONDS, signAccessToken } from "@/lib/auth/server/jwt";
import { findSession, findUserById, rotateSession } from "@/lib/db/mongodb/users.repository";
import { API_ERROR_CODES } from "@/types/api";

export const dynamic = "force-dynamic";

const signedOut = () => clearRefreshCookie(fail(401, API_ERROR_CODES.unauthorized, "Your session has ended. Sign in again."));

export async function POST() {
  const token = (await cookies()).get(cookieName())?.value;
  if (!token) return signedOut();
  try {
    const session = await findSession(hashToken(token));
    if (!session) return signedOut();
    const user = await findUserById(session.userId);
    if (!user || user.status !== "active") return signedOut();

    const next = newToken();
    await rotateSession(session._id, hashToken(next));
    const accessToken = await signAccessToken({ id: user._id.toHexString(), role: user.role });
    return setRefreshCookie(NextResponse.json({ data: { accessToken, expiresIn: ACCESS_TOKEN_SECONDS } }), next);
  } catch (error) {
    return authUnavailable(error);
  }
}

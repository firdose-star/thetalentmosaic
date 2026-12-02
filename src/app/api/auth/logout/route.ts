/**
 * POST /api/auth/logout — ends this browser's session on the server and
 * clears the cookie. Always succeeds, so signing out can't get stuck.
 */
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

import { clearRefreshCookie, cookieName } from "@/app/api/_lib/auth";
import { hashToken } from "@/lib/auth/server/crypto";
import { deleteSession } from "@/lib/db/mongodb/users.repository";
import { logger } from "@/lib/logger";

export const dynamic = "force-dynamic";

export async function POST() {
  const token = (await cookies()).get(cookieName())?.value;
  if (token) await deleteSession(hashToken(token)).catch((error) => logger.error("[auth] logout", error));
  return clearRefreshCookie(new NextResponse(null, { status: 204 }));
}

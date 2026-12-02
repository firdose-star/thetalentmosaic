/**
 * POST /api/auth/login { email, password } → { data: { accessToken, expiresIn, user } }
 * and the httpOnly refresh cookie.
 *
 * Wrong email and wrong password get the same answer, so the form can't be
 * used to find out who has an account. Five wrong passwords in a row lock the
 * account for 15 minutes.
 */
import { badRequest, fail } from "@/app/api/_lib/api-response";
import { authUnavailable, startSession } from "@/app/api/_lib/auth";
import { loginSchema } from "@/features/auth/schemas";
import { verifyPassword } from "@/lib/auth/server/crypto";
import { findUserByEmail, recordFailedLogin } from "@/lib/db/mongodb/users.repository";
import { API_ERROR_CODES } from "@/types/api";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const body = loginSchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return badRequest("Enter your email and password", body.error.issues);

  try {
    const user = await findUserByEmail(body.data.email);
    if (user?.lockedUntil && user.lockedUntil > new Date()) {
      return fail(429, API_ERROR_CODES.rateLimited, "Too many wrong passwords. Try again in 15 minutes, or ask an admin to reset it.");
    }
    const valid = await verifyPassword(body.data.password, user?.passwordHash);
    if (!user || !valid || user.status !== "active") {
      if (user && !valid) await recordFailedLogin(user);
      return fail(401, API_ERROR_CODES.unauthorized, "That email and password don't match.");
    }
    return await startSession(user, request);
  } catch (error) {
    return authUnavailable(error);
  }
}

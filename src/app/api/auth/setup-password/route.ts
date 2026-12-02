/**
 * The one-time setup / reset link.
 *
 * GET  /api/auth/setup-password?token=… → { name, email } while the link is valid.
 * POST /api/auth/setup-password { token, password, confirmPassword } → sets the
 *      password, uses the link up, signs out every other session, and signs
 *      this browser in.
 *
 * Links are made by an admin (Admin → User Access) and shared by hand — no
 * email is sent. They work once and expire after 7 days.
 */
import { badRequest, notFound, ok } from "@/app/api/_lib/api-response";
import { authUnavailable, startSession } from "@/app/api/_lib/auth";
import { setupPasswordSchema } from "@/features/auth/schemas";
import { hashPassword, hashToken } from "@/lib/auth/server/crypto";
import { deleteUserSessions, findUserBySetupToken, updateUser } from "@/lib/db/mongodb/users.repository";

export const dynamic = "force-dynamic";

const expired = () => notFound("This link has expired or was already used. Ask an admin for a new one.");

export async function GET(request: Request) {
  const token = new URL(request.url).searchParams.get("token") ?? "";
  if (token.length < 20) return expired();
  try {
    const user = await findUserBySetupToken(hashToken(token));
    return user ? ok({ name: user.name, email: user.email, hasPassword: Boolean(user.passwordHash) }) : expired();
  } catch (error) {
    return authUnavailable(error);
  }
}

export async function POST(request: Request) {
  const body = setupPasswordSchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return badRequest("Check the highlighted fields", body.error.issues);
  try {
    const user = await findUserBySetupToken(hashToken(body.data.token));
    if (!user) return expired();
    const now = new Date();
    await updateUser(
      user._id,
      { passwordHash: await hashPassword(body.data.password), status: "active", passwordChangedAt: now, failedLogins: 0 },
      ["setupTokenHash", "setupTokenExpiresAt", "lockedUntil"],
    );
    await deleteUserSessions(user._id);
    return await startSession({ ...user, status: "active" }, request);
  } catch (error) {
    return authUnavailable(error);
  }
}

/**
 * POST /api/auth/change-password { currentPassword, newPassword, confirmPassword }
 * — the signed-in user changes their own password. Every other session is
 * signed out; this browser gets a fresh one.
 */
import { badRequest, fail, unauthorized } from "@/app/api/_lib/api-response";
import { authUnavailable, startSession } from "@/app/api/_lib/auth";
import { getCaller } from "@/app/api/_lib/session";
import { changePasswordSchema } from "@/features/auth/schemas";
import { hashPassword, verifyPassword } from "@/lib/auth/server/crypto";
import { deleteUserSessions, findUserById, updateUser } from "@/lib/db/mongodb/users.repository";
import { API_ERROR_CODES } from "@/types/api";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const body = changePasswordSchema.safeParse(await request.json().catch(() => null));
  if (!body.success) return badRequest("Check the highlighted fields", body.error.issues);
  try {
    const caller = await getCaller(request);
    const user = caller && (await findUserById(caller.id));
    if (!user) return unauthorized();
    if (!(await verifyPassword(body.data.currentPassword, user.passwordHash))) {
      return fail(422, API_ERROR_CODES.validation, "Your current password isn't right.", {
        fieldErrors: { currentPassword: ["Your current password isn't right."] },
      });
    }
    await updateUser(user._id, { passwordHash: await hashPassword(body.data.newPassword), passwordChangedAt: new Date() });
    await deleteUserSessions(user._id);
    return await startSession(user, request);
  } catch (error) {
    return authUnavailable(error);
  }
}

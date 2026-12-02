/**
 * PATCH /api/admin/users/[id] { role?, status?, password? } — change someone's
 * role, switch their account off or back on, or set a password for them
 * (they're signed out everywhere and use it next time).
 *
 * Admins only. An admin can't demote or disable themselves, and the last
 * active admin can't be removed — so nobody is locked out of the admin side.
 */
import { badRequest, fail, notFound, ok, unauthorized } from "@/app/api/_lib/api-response";
import { toAccount } from "@/app/api/_lib/accounts";
import { authUnavailable } from "@/app/api/_lib/auth";
import { getCaller, isAdmin } from "@/app/api/_lib/session";
import { accountPatchSchema } from "@/features/auth/schemas";
import { hashPassword } from "@/lib/auth/server/crypto";
import { countActiveAdmins, deleteUserSessions, findUserById, updateUser, type UserDoc } from "@/lib/db/mongodb/users.repository";
import { API_ERROR_CODES } from "@/types/api";

export const dynamic = "force-dynamic";

export async function PATCH(request: Request, { params }: RouteContext<"/api/admin/users/[id]">) {
  try {
    const caller = await getCaller(request);
    if (!isAdmin(caller)) return unauthorized("Admins only");
    const body = accountPatchSchema.safeParse(await request.json().catch(() => null));
    if (!body.success) return badRequest("Check the highlighted fields", body.error.issues);
    const { id } = await params;
    const user = await findUserById(id);
    if (!user) return notFound("Account not found");

    const self = user._id.toHexString() === caller.id;
    const losesAdmin = user.role === "admin" && user.status === "active" && (body.data.role === "member" || body.data.status === "disabled");
    if (self && losesAdmin) return fail(409, API_ERROR_CODES.conflict, "You can't remove your own admin access — ask another admin.");
    if (losesAdmin && (await countActiveAdmins()) <= 1) return fail(409, API_ERROR_CODES.conflict, "This is the last admin. Make someone else an admin first.");

    const set: Partial<UserDoc> = {};
    const unset: (keyof UserDoc)[] = [];
    if (body.data.role) set.role = body.data.role;
    if (body.data.status) set.status = body.data.status === "active" && !user.passwordHash && !body.data.password ? "invited" : body.data.status;
    if (body.data.password) {
      set.passwordHash = await hashPassword(body.data.password);
      set.passwordChangedAt = new Date();
      set.failedLogins = 0;
      if (user.status === "invited" && body.data.status !== "disabled") set.status = "active";
      unset.push("lockedUntil", "setupTokenHash", "setupTokenExpiresAt");
    }
    const updated = await updateUser(user._id, set, unset);
    // New password or switched off → every existing session ends now.
    if (body.data.password || set.status === "disabled") await deleteUserSessions(user._id);
    return updated ? ok(toAccount(updated)) : notFound("Account not found");
  } catch (error) {
    return authUnavailable(error);
  }
}

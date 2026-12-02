/**
 * GET  /api/admin/users — every account.
 * POST /api/admin/users { email, name, role, memberId? } — create an account
 *      and its one-time setup link (returned once; share it by hand).
 *
 * Admins only.
 */
import { MongoServerError } from "mongodb";

import { badRequest, fail, ok, unauthorized } from "@/app/api/_lib/api-response";
import { issueSetupLink, toAccount } from "@/app/api/_lib/accounts";
import { authUnavailable } from "@/app/api/_lib/auth";
import { getCaller, isAdmin } from "@/app/api/_lib/session";
import { accountCreateSchema } from "@/features/auth/schemas";
import { insertUser, listUsers } from "@/lib/db/mongodb/users.repository";
import { API_ERROR_CODES } from "@/types/api";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    if (!isAdmin(await getCaller(request))) return unauthorized("Admins only");
    return ok((await listUsers()).map(toAccount));
  } catch (error) {
    return authUnavailable(error);
  }
}

export async function POST(request: Request) {
  try {
    const caller = await getCaller(request);
    if (!isAdmin(caller)) return unauthorized("Admins only");
    const body = accountCreateSchema.safeParse(await request.json().catch(() => null));
    if (!body.success) return badRequest("Check the highlighted fields", body.error.issues);
    const now = new Date();
    const user = await insertUser({
      email: body.data.email,
      name: body.data.name,
      role: body.data.role,
      status: "invited",
      memberId: body.data.memberId,
      failedLogins: 0,
      createdAt: now,
      updatedAt: now,
      createdBy: caller.email,
    });
    const link = await issueSetupLink(user, request);
    return ok({ account: toAccount({ ...user, setupTokenExpiresAt: new Date(link.expiresAt) }), ...link }, undefined, 201);
  } catch (error) {
    if (error instanceof MongoServerError && error.code === 11000) {
      return fail(409, API_ERROR_CODES.conflict, "There's already an account with that email.");
    }
    return authUnavailable(error);
  }
}

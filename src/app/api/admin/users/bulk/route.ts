/**
 * POST /api/admin/users/bulk { accounts: [{ email, name, memberId? }] } —
 * member accounts for many community members at once. Existing emails are
 * skipped. No links are made here: an admin makes each one when they're ready
 * to share it. Admins only.
 */
import { MongoServerError } from "mongodb";

import { badRequest, ok, unauthorized } from "@/app/api/_lib/api-response";
import { authUnavailable } from "@/app/api/_lib/auth";
import { getCaller, isAdmin } from "@/app/api/_lib/session";
import { accountBulkSchema } from "@/features/auth/schemas";
import { insertUser } from "@/lib/db/mongodb/users.repository";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(request: Request) {
  try {
    const caller = await getCaller(request);
    if (!isAdmin(caller)) return unauthorized("Admins only");
    const body = accountBulkSchema.safeParse(await request.json().catch(() => null));
    if (!body.success) return badRequest("Some of those accounts aren't valid", body.error.issues);

    let created = 0;
    let skipped = 0;
    for (const a of body.data.accounts) {
      const now = new Date();
      try {
        await insertUser({ email: a.email, name: a.name, memberId: a.memberId, role: "member", status: "invited", failedLogins: 0, createdAt: now, updatedAt: now, createdBy: caller.email });
        created++;
      } catch (error) {
        if (error instanceof MongoServerError && error.code === 11000) skipped++;
        else throw error;
      }
    }
    return ok({ created, skipped });
  } catch (error) {
    return authUnavailable(error);
  }
}

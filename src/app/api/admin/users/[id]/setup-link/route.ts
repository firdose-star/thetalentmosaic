/**
 * POST /api/admin/users/[id]/setup-link — a new one-time link for someone to
 * set (or reset) their own password. Shown once; the previous link stops
 * working. No email is sent — the admin shares it. Admins only.
 */
import { notFound, ok, unauthorized } from "@/app/api/_lib/api-response";
import { issueSetupLink } from "@/app/api/_lib/accounts";
import { authUnavailable } from "@/app/api/_lib/auth";
import { getCaller, isAdmin } from "@/app/api/_lib/session";
import { findUserById } from "@/lib/db/mongodb/users.repository";

export const dynamic = "force-dynamic";

export async function POST(request: Request, { params }: RouteContext<"/api/admin/users/[id]/setup-link">) {
  try {
    if (!isAdmin(await getCaller(request))) return unauthorized("Admins only");
    const { id } = await params;
    const user = await findUserById(id);
    if (!user || user.status === "disabled") return notFound("Account not found, or switched off");
    return ok(await issueSetupLink(user, request));
  } catch (error) {
    return authUnavailable(error);
  }
}

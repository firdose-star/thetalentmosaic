/**
 * GET /api/auth/me — the signed-in user (from the Bearer access token).
 */
import { ok, unauthorized } from "@/app/api/_lib/api-response";
import { authUnavailable, toCurrentUser } from "@/app/api/_lib/auth";
import { getCaller } from "@/app/api/_lib/session";
import { findUserById } from "@/lib/db/mongodb/users.repository";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const caller = await getCaller(request);
    const user = caller && (await findUserById(caller.id));
    return user ? ok(toCurrentUser(user)) : unauthorized();
  } catch (error) {
    return authUnavailable(error);
  }
}

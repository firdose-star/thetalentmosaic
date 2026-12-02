/**
 * GET /api/health
 *
 * Liveness for this app plus reachability of its database. Always 200: the
 * app IS up; the payload reports MongoDB separately, so a database blip
 * doesn't make an uptime check kill the app.
 *
 * `build` says which commit is live — open /api/health after a push to
 * confirm Vercel published it. `auth` says whether sign-in can work here
 * (the database and AUTH_JWT_SECRET are both configured).
 */
import { ok } from "@/app/api/_lib/api-response";
import { getServerEnv } from "@/lib/config/env";
import { pingDb } from "@/lib/db/mongodb/connect";

// Health must never be cached or prerendered.
export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET() {
  const startedAt = performance.now();
  const { MONGODB_URI, MONGODB_DB, AUTH_JWT_SECRET, VERCEL_GIT_COMMIT_SHA, VERCEL_ENV } = getServerEnv();
  const database: "ok" | "down" | "not_configured" = !MONGODB_URI ? "not_configured" : (await pingDb()) ? "ok" : "down";
  const latencyMs = Math.round(performance.now() - startedAt);

  return ok({
    status: database === "ok" ? "ok" : "degraded",
    services: { frontend: "ok" as const, database },
    auth: database === "ok" && AUTH_JWT_SECRET ? "ready" : "not_configured",
    // Which required settings this deployment can see — names only, never values.
    config: {
      MONGODB_URI: Boolean(MONGODB_URI),
      MONGODB_DB: Boolean(MONGODB_DB),
      AUTH_JWT_SECRET: Boolean(AUTH_JWT_SECRET),
    },
    latencyMs,
    build: { commit: VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ?? "local", environment: VERCEL_ENV ?? "local" },
    timestamp: new Date().toISOString(),
  });
}

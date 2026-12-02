/**
 * GET /api/drive/album?moments=<Drive link>&photos=<Drive link> — an event's
 * photos: the hero (Moments), the hand-picked best, and (for admins) the rest. See
 * src/lib/drive/album.ts. Only Google Drive links are accepted; `event` (the
 * event id) holds uploaded photos for an event with no Drive links.
 */
import { NextResponse, type NextRequest } from "next/server";

import { badRequest, serverError, unauthorized } from "@/app/api/_lib/api-response";
import { getCaller, isMember } from "@/app/api/_lib/session";
import { isDriveId, parseDriveUrl } from "@/lib/drive";
import { buildAlbum } from "@/lib/drive/album";

export const dynamic = "force-dynamic";

const driveLink = (value: string | null) =>
  value && /^https:\/\/drive\.google\.com\//.test(value) && parseDriveUrl(value) ? value : null;

export async function GET(request: NextRequest) {
  if (!isMember(await getCaller(request))) return unauthorized();
  const query = request.nextUrl.searchParams;
  const moments = driveLink(query.get("moments"));
  const photos = driveLink(query.get("photos"));
  const eventId = query.get("event");
  const event = eventId && isDriveId(eventId) ? eventId : null;
  if (!moments && !photos && !event) return badRequest("Pass a Google Drive link as moments or photos, or an event id");

  try {
    return NextResponse.json(await buildAlbum({ moments, photos, event }), { headers: { "Cache-Control": "no-store" } });
  } catch {
    return serverError("Couldn't read the Drive folder — is it shared as 'Anyone with the link'?");
  }
}

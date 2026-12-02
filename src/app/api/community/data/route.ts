/**
 * GET /api/community/data — the real community, read on the server from the
 * Mastersheet exports in `data/` (git-ignored: they hold personal details):
 *
 *   data/community-form.csv      → members
 *   data/community-catchups.csv  → events
 *   data/vendor-form.csv         → Library vendors
 *
 * Each path can be overridden with COMMUNITY_FORM_CSV, CATCHUPS_CSV and
 * VENDOR_FORM_CSV. Missing files simply mean that section starts empty.
 *
 * Signed-in users only. Members' emails and WhatsApp numbers, and the import
 * report (which names people with bad data), go to admins only.
 */
import { readFile } from "node:fs/promises";
import path from "node:path";

import { NextResponse } from "next/server";

import { unauthorized } from "@/app/api/_lib/api-response";
import { getCaller, isAdmin, isMember } from "@/app/api/_lib/session";
import { importMastersheet } from "@/lib/community-import";

export const dynamic = "force-dynamic";

const read = (file: string) => readFile(file, "utf8").catch(() => undefined);

export async function GET(request: Request) {
  const caller = await getCaller(request);
  if (!isMember(caller)) return unauthorized();
  const dir = path.join(process.cwd(), "data");
  const [form, catchups, vendors] = await Promise.all([
    read(process.env.COMMUNITY_FORM_CSV ?? path.join(dir, "community-form.csv")),
    read(process.env.CATCHUPS_CSV ?? path.join(dir, "community-catchups.csv")),
    read(process.env.VENDOR_FORM_CSV ?? path.join(dir, "vendor-form.csv")),
  ]);

  if (!form && !catchups && !vendors) {
    return NextResponse.json({ source: "empty" }, { status: 404, headers: { "Cache-Control": "no-store" } });
  }
  const data = importMastersheet({ form, catchups, vendors });
  if (!isAdmin(caller)) {
    // Contact details are for admins; members see the directory without them.
    data.members = data.members.map((m) => ({ ...m, email: "", whatsapp: "", formEmail: undefined }));
    data.report = { ...data.report, invalid: { birthday: [], linkedin: [], whatsapp: [], timestamp: [] } };
  }
  return NextResponse.json(data, { headers: { "Cache-Control": "no-store" } });
}

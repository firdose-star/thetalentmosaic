/**
 * Loads the real community (the Mastersheet exports, served by
 * /api/community/data) into the shared store before any page reads it.
 * When no export is present (404), every section starts empty; any other
 * failure throws, so the gate can show it and retry instead of quietly
 * rendering an empty dashboard.
 */
import { api } from "@/lib/api/client";
import { ENDPOINTS } from "@/lib/api/endpoints";
import { isApiError } from "@/lib/api/http-error";
import { applyCommunityImport, communitySource, communityStore, type CommunityImportPayload, type CommunitySource } from "@/lib/sample-data";

export async function loadCommunityData(): Promise<CommunitySource & { members?: number }> {
  let data: CommunityImportPayload;
  try {
    data = await api.get<CommunityImportPayload>(ENDPOINTS.community.data, { cache: "no-store" });
  } catch (error) {
    if (isApiError(error) && error.isNotFound) return { kind: "empty" };
    throw error;
  }
  applyCommunityImport(data);
  return { ...communitySource, members: data.members.length };
}

/**
 * True when an import that did load is no longer in the store — the store
 * module was re-evaluated (a dev hot reload), so it must be loaded again.
 */
export function communityDataLost(loaded: CommunitySource & { members?: number }): boolean {
  return loaded.kind === "mastersheet" && (loaded.members ?? 0) > 0 && communityStore.members.length === 0;
}

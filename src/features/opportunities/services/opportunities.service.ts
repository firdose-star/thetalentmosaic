/**
 * Opportunities API calls — the job feed in this app's Route Handlers
 * (MongoDB), through the shared API client (signed in, silent refresh).
 * Members only ever receive approved roles; the server decides who gets
 * contact details, and refuses admin calls from non-admins.
 */
import { api } from "@/lib/api/client";
import { ENDPOINTS, toQueryString } from "@/lib/api/endpoints";
import { isApiError } from "@/lib/api/http-error";
import { logAdminAction } from "@/lib/sample-data";
import type { CollectorKind, IngestRun, IngestSource, RoleListing, RoleStatus } from "@/types/roles";

import type { IngestSourceInput, IngestUrlInput, RoleInput, RolePatch } from "../schemas";

/** Board filters, as the API takes them. */
export interface RoleFilters {
  family?: string;
  city?: string;
  remote?: string;
  type?: string;
  industry?: string;
  exp?: string;
  q?: string;
  sort?: string;
  page?: number;
}

const label = (r: RoleListing) => `${r.title} · ${r.company.name}`;

export const opportunitiesService = {
  list: async (filters: RoleFilters) => {
    const { items, meta } = await api.list<RoleListing>(`${ENDPOINTS.roles.list}${toQueryString(filters)}`);
    return { roles: items, total: meta.total ?? items.length, page: meta.page ?? 1, pageSize: meta.pageSize ?? items.length, cities: meta.cities ?? [] };
  },

  detail: async (id: string): Promise<RoleListing | null> => {
    try {
      return await api.get<RoleListing>(ENDPOINTS.roles.detail(id));
    } catch (error) {
      if (isApiError(error) && error.isNotFound) return null;
      throw error;
    }
  },

  // ── Admin ──
  adminList: async (status: RoleStatus, page: number) => {
    const { items, meta } = await api.list<RoleListing>(`${ENDPOINTS.adminRoles.list}${toQueryString({ status, page })}`);
    return {
      roles: items,
      total: meta.total ?? items.length,
      page: meta.page ?? page,
      pageSize: meta.pageSize ?? 20,
      counts: (meta.counts ?? {}) as Partial<Record<RoleStatus, number>>,
    };
  },

  create: async (input: RoleInput) => {
    const role = await api.post<RoleListing>(ENDPOINTS.adminRoles.list, input);
    logAdminAction({ actor: "Admin", action: "Added a role", object: label(role) });
    return role;
  },

  update: async ({ id, patch }: { id: string; patch: RolePatch }) => {
    const role = await api.patch<RoleListing>(ENDPOINTS.adminRoles.detail(id), patch);
    const action = patch.status && Object.keys(patch).length === 1 ? `Marked a role ${patch.status}` : "Edited a role";
    logAdminAction({ actor: "Admin", action, object: label(role) });
    return role;
  },

  remove: async (role: RoleListing) => {
    await api.delete(ENDPOINTS.adminRoles.detail(role.id));
    logAdminAction({ actor: "Admin", action: "Deleted a role", object: label(role) });
  },

  fromUrl: async (input: IngestUrlInput) => {
    const role = await api.post<RoleListing>(ENDPOINTS.adminRoles.fromUrl, input, { timeoutMs: 90_000 });
    logAdminAction({ actor: "Admin", action: "Added a role from a URL", object: label(role) });
    return role;
  },

  feed: () => api.get<{ sources: IngestSource[]; runs: IngestRun[] }>(ENDPOINTS.ingest.sources),

  addSource: (input: IngestSourceInput) => api.post<IngestSource>(ENDPOINTS.ingest.sources, input),

  toggleSource: ({ id, enabled }: { id: string; enabled: boolean }) =>
    api.patch<IngestSource>(ENDPOINTS.ingest.source(id), { enabled }),

  runNow: async (target: { source: CollectorKind | "all"; id?: string }) => {
    // A full run reads up to 60 new postings — give it the server's 5 minutes.
    const summaries = await api.post<{ source: CollectorKind; inserted: number; updated: number; errors: string[] }[]>(
      `${ENDPOINTS.ingest.run}${toQueryString(target)}`,
      undefined,
      { timeoutMs: 300_000 },
    );
    logAdminAction({ actor: "Admin", action: "Ran the job feed", object: target.id ? "one board" : target.source });
    return summaries;
  },
};

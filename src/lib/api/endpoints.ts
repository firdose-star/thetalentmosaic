/**
 * Every API path in one place. Services import from here — never inline a
 * path string, so a route rename is a single-file change.
 *
 * Paths are relative to `NEXT_PUBLIC_API_BASE_URL` — "/api", this app's own
 * Route Handlers, unless it points at a separate backend.
 */

export const ENDPOINTS = {
  health: "/health",

  auth: {
    login: "/auth/login",
    logout: "/auth/logout",
    refresh: "/auth/refresh",
    me: "/auth/me",
    /** The one-time setup / reset link: GET ?token= to check it, POST to set the password. */
    setupPassword: "/auth/setup-password",
    changePassword: "/auth/change-password",
  },

  /** Admin: sign-in accounts. */
  accounts: {
    root: "/admin/users",
    bulk: "/admin/users/bulk",
    detail: (id: string) => `/admin/users/${id}`,
    setupLink: (id: string) => `/admin/users/${id}/setup-link`,
  },

  /** The boilerplate's reference slice (src/features/users) — not wired to a route here. */
  users: {
    root: "/users",
    detail: (id: string) => `/users/${id}`,
    status: (id: string) => `/users/${id}/status`,
  },

  community: {
    data: "/community/data",
  },

  photos: {
    album: "/drive/album",
    highlights: "/drive/highlights",
    upload: "/drive/upload",
  },

  roles: {
    list: "/roles",
    detail: (id: string) => `/roles/${id}`,
  },
  adminRoles: {
    list: "/admin/roles",
    detail: (id: string) => `/admin/roles/${id}`,
    fromUrl: "/admin/ingest/url",
  },
  ingest: {
    sources: "/admin/ingest/sources",
    source: (id: string) => `/admin/ingest/sources/${id}`,
    run: "/admin/ingest/run",
    reclassify: "/admin/ingest/reclassify",
  },
} as const;

/** Serialize list params to a query string, dropping empty values. `''` when none. */
export function toQueryString<T extends object>(
  params?: T | undefined,
): string {
  if (!params) return "";
  const search = new URLSearchParams();

  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === "") continue;
    if (Array.isArray(value)) {
      value.forEach((entry) => search.append(key, String(entry)));
    } else {
      search.set(key, String(value));
    }
  }

  const query = search.toString();
  return query ? `?${query}` : "";
}

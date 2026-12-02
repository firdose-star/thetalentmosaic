/**
 * Event photos, served by this app from the Google Drive links on each event
 * (see src/lib/drive). Same-origin Route Handlers, like community-data.ts.
 * Image URLs stay plain links (an <img> can't send a token); the album, saves
 * and uploads go through the API client, signed in.
 */
import { api } from "@/lib/api/client";
import { ENDPOINTS, toQueryString } from "@/lib/api/endpoints";

export interface EventAlbum {
  hero: string | null;
  /** The photos members see: all of the event's, best first, or the admin's own list. */
  best: string[];
  /** True when the cover is one of the picks (no Moments picture), so saves must keep it. */
  heroIsPick: boolean;
  /** Admin picking only: the whole folder, best-scored first, burst shots left out. */
  candidates: string[];
  /** Removed by an admin (e.g. the Moments picture); kept so they can be restored. */
  hidden: string[];
  ranking: "curated" | "unpicked" | "scoring";
  /** Where an admin's picks are saved. */
  albumKey: string | null;
}

/** Most photos an event shows (every photo, in practice; admins remove what they don't want). */
export const BEST_MAX = 500;

export type PhotoSize = "thumb" | "large";

export const photoUrl = (id: string, size: PhotoSize = "thumb") => `/api/drive/image/${id}?size=${size}`;

export async function loadEventAlbum(links: { moments?: string; photos?: string; event: string }): Promise<EventAlbum> {
  return api.get<EventAlbum>(`${ENDPOINTS.photos.album}${toQueryString(links)}`, { cache: "no-store" });
}

/** Admin only. */
export async function saveEventHighlights(albumKey: string, ids: string[], hidden?: string[]) {
  await api.put(ENDPOINTS.photos.highlights, { albumKey, ids, hidden });
}

/** Admin: upload photos from this computer; returns the new photo ids. */
export async function uploadEventPhotos(files: File[]): Promise<{ ids: string[]; rejected: string[] }> {
  const form = new FormData();
  for (const file of files) form.append("photos", file);
  return api.post<{ ids: string[]; rejected: string[] }>(ENDPOINTS.photos.upload, form, { timeoutMs: 120_000 });
}

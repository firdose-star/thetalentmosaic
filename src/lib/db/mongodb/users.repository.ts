/**
 * `users` — everyone who can sign in — and `sessions` — one document per
 * signed-in browser, holding the hash of its refresh cookie.
 *
 * Authorization rules live in the Route Handlers (`getCaller`, `isAdmin`);
 * this file keeps every query in one place and never returns a password hash
 * or token hash to a caller that didn't ask for one.
 */
import "server-only";

import type { ObjectId, WithId } from "mongodb";

import { getDb } from "./connect";
import { isValidObjectId, toObjectId } from "./ids";

export type AccountRole = "admin" | "member";
/** invited = no password yet (setup link pending); disabled = can't sign in. */
export type AccountStatus = "invited" | "active" | "disabled";

export interface UserDoc {
  _id: ObjectId;
  /** Lower-cased; unique. */
  email: string;
  name: string;
  role: AccountRole;
  status: AccountStatus;
  passwordHash?: string;
  /** SHA-256 of the one-time setup / reset link, and when it stops working. */
  setupTokenHash?: string;
  setupTokenExpiresAt?: Date;
  /** The Community Form member this account belongs to, when known. */
  memberId?: string;
  failedLogins: number;
  lockedUntil?: Date;
  lastLoginAt?: Date;
  passwordChangedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
  createdBy?: string;
}

export interface SessionDoc {
  _id: ObjectId;
  userId: ObjectId;
  tokenHash: string;
  expiresAt: Date;
  createdAt: Date;
  lastUsedAt: Date;
  userAgent?: string;
}

async function users() {
  return (await getDb()).collection<UserDoc>("users");
}
async function sessions() {
  return (await getDb()).collection<SessionDoc>("sessions");
}

let indexes: Promise<unknown> | null = null;
export function ensureAuthIndexes() {
  indexes ??= (async () => {
    await (await users()).createIndexes([
      { key: { email: 1 }, name: "email", unique: true },
      { key: { setupTokenHash: 1 }, name: "setup_token", sparse: true },
    ]);
    await (await sessions()).createIndexes([
      { key: { tokenHash: 1 }, name: "token", unique: true },
      { key: { userId: 1 }, name: "user" },
      // Mongo deletes expired sessions by itself.
      { key: { expiresAt: 1 }, name: "expire", expireAfterSeconds: 0 },
    ]);
  })().catch((error) => {
    indexes = null;
    throw error;
  });
  return indexes;
}

export const normaliseEmail = (email: string) => email.trim().toLowerCase();

/* ── Users ────────────────────────────────────────────────────────────────── */

export async function findUserByEmail(email: string) {
  await ensureAuthIndexes();
  return (await users()).findOne({ email: normaliseEmail(email) });
}

export async function findUserById(id: string | ObjectId) {
  if (typeof id === "string" && !isValidObjectId(id)) return null;
  return (await users()).findOne({ _id: toObjectId(id) });
}

export async function findUserBySetupToken(tokenHash: string) {
  await ensureAuthIndexes();
  return (await users()).findOne({ setupTokenHash: tokenHash, setupTokenExpiresAt: { $gt: new Date() }, status: { $ne: "disabled" } });
}

export async function listUsers() {
  return (await users()).find({}, { projection: { passwordHash: 0, setupTokenHash: 0 } }).sort({ role: 1, name: 1 }).toArray();
}

export async function countActiveAdmins() {
  return (await users()).countDocuments({ role: "admin", status: "active" });
}

export async function insertUser(doc: Omit<UserDoc, "_id">): Promise<WithId<UserDoc>> {
  await ensureAuthIndexes();
  const result = await (await users()).insertOne({ ...doc, email: normaliseEmail(doc.email) } as UserDoc);
  return { ...doc, _id: result.insertedId } as WithId<UserDoc>;
}

export async function updateUser(id: ObjectId, set: Partial<UserDoc>, unset: (keyof UserDoc)[] = []) {
  const update: Record<string, unknown> = { $set: { ...set, updatedAt: new Date() } };
  if (unset.length) update.$unset = Object.fromEntries(unset.map((k) => [k, ""]));
  return (await users()).findOneAndUpdate({ _id: id }, update, { returnDocument: "after", projection: { passwordHash: 0, setupTokenHash: 0 } });
}

/** A wrong password: count it, and lock the account for 15 minutes after 5 in a row. */
export async function recordFailedLogin(user: WithId<UserDoc>) {
  const failed = (user.failedLogins ?? 0) + 1;
  const lock = failed >= 5 ? { lockedUntil: new Date(Date.now() + 15 * 60_000), failedLogins: 0 } : { failedLogins: failed };
  await (await users()).updateOne({ _id: user._id }, { $set: lock });
}

/* ── Sessions ─────────────────────────────────────────────────────────────── */

export const SESSION_DAYS = 30;

export async function createSession(userId: ObjectId, tokenHash: string, userAgent?: string) {
  await ensureAuthIndexes();
  const now = new Date();
  await (await sessions()).insertOne({
    userId,
    tokenHash,
    createdAt: now,
    lastUsedAt: now,
    expiresAt: new Date(now.getTime() + SESSION_DAYS * 864e5),
    userAgent: userAgent?.slice(0, 300),
  } as SessionDoc);
}

export async function findSession(tokenHash: string) {
  return (await sessions()).findOne({ tokenHash, expiresAt: { $gt: new Date() } });
}

/** Rotate: the old cookie stops working the moment the new one is issued. */
export async function rotateSession(id: ObjectId, newTokenHash: string) {
  const now = new Date();
  await (await sessions()).updateOne(
    { _id: id },
    { $set: { tokenHash: newTokenHash, lastUsedAt: now, expiresAt: new Date(now.getTime() + SESSION_DAYS * 864e5) } },
  );
}

export async function deleteSession(tokenHash: string) {
  await (await sessions()).deleteOne({ tokenHash });
}

/** Sign someone out everywhere (password changed, account disabled). */
export async function deleteUserSessions(userId: ObjectId) {
  await (await sessions()).deleteMany({ userId });
}

/**
 * Password hashing and token helpers. SERVER ONLY.
 *
 * Passwords: scrypt (memory-hard, built into Node — no native dependency to
 * break on Vercel), a 16-byte random salt per password, stored as
 * `scrypt$N$r$p$salt$hash` so the cost can be raised later without breaking
 * existing hashes.
 *
 * Opaque tokens (refresh cookies, setup links): 32 random bytes. Only their
 * SHA-256 is stored, so a database leak hands nobody a working session or link.
 */
import "server-only";

import { createHash, randomBytes, scrypt as scryptCb, timingSafeEqual, type ScryptOptions } from "node:crypto";

const scrypt = (password: string, salt: Buffer, keylen: number, options: ScryptOptions) =>
  new Promise<Buffer>((resolve, reject) =>
    scryptCb(password, salt, keylen, options, (error, key) => (error ? reject(error) : resolve(key))),
  );

const COST = { N: 16_384, r: 8, p: 1 };
const KEY_LENGTH = 64;

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await scrypt(password, salt, KEY_LENGTH, { ...COST, maxmem: 64 * 1024 * 1024 });
  return ["scrypt", COST.N, COST.r, COST.p, salt.toString("base64url"), key.toString("base64url")].join("$");
}

export async function verifyPassword(password: string, stored: string | undefined): Promise<boolean> {
  if (!stored) {
    // Same work as a real check, so "no such user" can't be told apart by timing.
    await hashPassword(password);
    return false;
  }
  const [scheme, N, r, p, salt, hash] = stored.split("$");
  if (scheme !== "scrypt" || !salt || !hash) return false;
  const expected = Buffer.from(hash, "base64url");
  const key = await scrypt(password, Buffer.from(salt, "base64url"), expected.length, {
    N: Number(N),
    r: Number(r),
    p: Number(p),
    maxmem: 64 * 1024 * 1024,
  });
  return key.length === expected.length && timingSafeEqual(key, expected);
}

/** A random, URL-safe token (refresh cookie, setup link). */
export const newToken = () => randomBytes(32).toString("base64url");

/** What is stored in place of a token. */
export const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

/** Passwords members choose: long enough to resist guessing, no composition rules. */
export const PASSWORD_RULES = { minLength: 10, maxLength: 200 } as const;

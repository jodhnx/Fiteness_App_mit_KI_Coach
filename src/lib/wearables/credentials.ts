/**
 * Token material only. Persistence is intentionally absent until the
 * isolated test database exists. The raw token is never logged here.
 */

import { createHash, randomBytes, timingSafeEqual } from "node:crypto";

export type IssuedWearableToken = {
  /** Show once to the signed-in user. Do not store. */
  raw: string;
  /** The only value that may be persisted later. */
  hash: string;
};

export function hashWearableToken(raw: string): string {
  return createHash("sha256").update(raw, "utf8").digest("hex");
}

export function createWearableToken(): IssuedWearableToken {
  const raw = randomBytes(32).toString("base64url");
  return { raw, hash: hashWearableToken(raw) };
}

export function wearableTokenMatches(raw: string, hash: string): boolean {
  const actual = Buffer.from(hashWearableToken(raw), "hex");
  const expected = Buffer.from(hash, "hex");
  if (actual.length !== expected.length || expected.length !== 32) return false;
  return timingSafeEqual(actual, expected);
}

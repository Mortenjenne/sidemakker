import { createHash, randomBytes } from "node:crypto";

/** A random key for a cookie, far too long to guess. */
export const newDeviceKey = () => randomBytes(32).toString("base64url");

/** What is kept in the database, so a copy of it can't be used to get in. */
export const fingerprintOf = (key: string) => createHash("sha256").update(key).digest();

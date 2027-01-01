// The command on the server runs this file as it is, so it may not import anything of ours.
import { createCipheriv, createDecipheriv, hkdfSync, randomBytes } from "node:crypto";
import { Secret, TOTP } from "otpauth";

/** What every authenticator app expects. */
const CODE = { algorithm: "SHA1", digits: 6, period: 30 };
/** How long each code is shown, in milliseconds. */
export const SHOWN_FOR = CODE.period * 1_000;
/** How many codes before and after the one right now are accepted, because clocks differ. */
const NEIGHBOURS = 1;

/** A new key for a phone: 20 random bytes, in the letters that authenticator apps use. */
export const newKey = (): string => new Secret({ size: 20 }).base32;

/** What the QR code says. */
export function addressOf(key: string, email: string): string {
  return new TOTP({ ...CODE, issuer: "Sidemakker", label: email, secret: key }).toString();
}

/**
 * The number of the half minute that a code belongs to, or null if it isn't right. The number only
 * grows, so a code that has been used is one whose number isn't higher than the last.
 */
export function stepOf(
  key: string,
  code: string,
  now: number,
  neighbours = NEIGHBOURS,
): number | null {
  const asked = { ...CODE, secret: Secret.fromBase32(key), timestamp: now };
  const apart = TOTP.validate({ ...asked, token: code, window: neighbours });
  return apart === null ? null : TOTP.counter({ period: CODE.period, timestamp: now }) + apart;
}

/** The setting is random and long, so it needs no slow work to be safe, unlike a typed password. */
const SHORTEST = 32;

function lockFrom(password: string | undefined, salt: Buffer): Buffer {
  if (!password || password.length < SHORTEST) {
    throw new Error(
      `PHONE_PASSWORD is missing, or has less than ${SHORTEST} characters. See .env.example.`,
    );
  }
  return Buffer.from(hkdfSync("sha256", password, salt, "sidemakker phone", 32));
}

/** What to store instead of the key. A copy of the database is then not enough to make codes. */
export function lockKey(key: string, password: string | undefined): string {
  const [salt, nonce] = [randomBytes(16), randomBytes(12)];
  const lock = createCipheriv("aes-256-gcm", lockFrom(password, salt), nonce);
  const locked = Buffer.concat([lock.update(key, "utf8"), lock.final()]);
  return Buffer.concat([salt, nonce, lock.getAuthTag(), locked]).toString("base64");
}

/** Fails if the password is another one, or if what was stored has been changed. */
export function unlockKey(stored: string, password: string | undefined): string {
  const bytes = Buffer.from(stored, "base64");
  const [salt, nonce, tag] = [
    bytes.subarray(0, 16),
    bytes.subarray(16, 28),
    bytes.subarray(28, 44),
  ];
  const lock = createDecipheriv("aes-256-gcm", lockFrom(password, salt), nonce, {
    authTagLength: 16,
  });
  lock.setAuthTag(tag);
  return Buffer.concat([lock.update(bytes.subarray(44)), lock.final()]).toString("utf8");
}

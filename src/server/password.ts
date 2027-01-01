// The command on the server runs this file as it is, so it may only import what Node has built in.
import { argon2, randomBytes, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const hash = promisify(argon2);

/**
 * Twice the work that OWASP asks for as the least: 46 MiB of memory, gone through two times instead
 * of one. It may be raised, because every stored password remembers what it was made with.
 */
const COST = { memory: 47_104, passes: 2, parallelism: 1 };
const MADE_WITH = `$argon2id$v=19$m=${COST.memory},t=${COST.passes},p=${COST.parallelism}`;
const LENGTH = 32;

/** A sentence of a few words is long enough, and can't be found by trying. */
const SHORTEST = 20;
/** Far more than anyone types, and short enough that reading it is no work. */
export const LONGEST_PASSWORD = 1_000;

/** What is wrong with a new password, or null if it can be used. */
export function problemWith(password: string): string | null {
  const { length } = password;
  if (length < SHORTEST) return `The password needs at least ${SHORTEST} characters`;
  if (length > LONGEST_PASSWORD)
    return `The password can have at most ${LONGEST_PASSWORD} characters`;
  return /\p{Cc}/u.test(password) ? "The password must be one line of ordinary characters" : null;
}

/** To compare with when there is no account. No password fits it. */
export const NOBODYS_PASSWORD = `${MADE_WITH}$${"A".repeat(22)}$${"A".repeat(43)}`;

/** å can be written in two ways that look the same, and a phone may choose another than a computer. */
const asBytes = (password: string) => Buffer.from(password.normalize("NFC"), "utf8");
const asText = (bytes: Buffer) => bytes.toString("base64").replaceAll("=", "");

/** What to store instead of the password, in the format that other programs use for Argon2. */
export async function lockPassword(password: string): Promise<string> {
  const nonce = randomBytes(16);
  const message = asBytes(password);
  const made = await hash("argon2id", { message, nonce, tagLength: LENGTH, ...COST });
  return `${MADE_WITH}$${asText(nonce)}$${asText(made)}`;
}

const STORED = /^\$argon2id\$v=19\$m=(\d+),t=(\d+),p=(\d+)\$([\w+/]+)\$([\w+/]+)$/;

/** Takes as long however much of the password is right. */
export async function isPassword(password: string, stored: string): Promise<boolean> {
  const [, memory, passes, parallelism, nonce, made] = STORED.exec(stored) ?? [];
  if (!nonce || !made) throw new Error("The stored password can't be read");
  const right = Buffer.from(made, "base64");
  const tried = await hash("argon2id", {
    message: asBytes(password),
    nonce: Buffer.from(nonce, "base64"),
    tagLength: right.length,
    memory: Number(memory),
    passes: Number(passes),
    parallelism: Number(parallelism),
  });
  return timingSafeEqual(tried, right);
}

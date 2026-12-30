import { randomInt } from "node:crypto";

/** 28 letters and digits, at most one of those that look alike: not 0 O 1 I L, not S (5), Z (2) or V (U). */
const LETTERS = "23456789ABCDEFGHJKMNPQRTUWXY";
const LENGTH = 8;

/** A new random code. */
export function newClassCode(): string {
  return Array.from({ length: LENGTH }, () => LETTERS[randomInt(LETTERS.length)]).join("");
}

/** The code as we store it, whatever case, spaces or dashes it was typed with. Empty if there is none. */
export function readClassCode(typed: unknown): string {
  if (typeof typed !== "string") return "";
  return typed.replace(/[\s\u200b\p{Pd}]/gu, "").toUpperCase();
}

/** Could it be a code at all? If not, there is no need to ask the database. */
export function isClassCode(code: string): boolean {
  return code.length === LENGTH && Array.from(code).every((letter) => LETTERS.includes(letter));
}

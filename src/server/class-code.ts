/** The code as we store it, whatever case, spaces or dashes it was typed with. Empty if there is none. */
export function readClassCode(typed: unknown): string {
  if (typeof typed !== "string") return "";
  return typed.replace(/[\s\u200b\p{Pd}]/gu, "").toUpperCase();
}

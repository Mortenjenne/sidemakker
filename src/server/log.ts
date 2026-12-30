/**
 * Writes that something failed, but not with what. The database's own messages can quote names and
 * codes, and those must never end up in a log.
 */
export function logFailure(what: string, error: unknown) {
  const code = error instanceof Error && "code" in error ? String(error.code) : "unknown";
  console.error(`${what} failed (${code.replace(/[^\w-]/g, "").slice(0, 40)})`);
}

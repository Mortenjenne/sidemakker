/**
 * The web server in front of the app adds the address it was called from as the last one. What
 * comes before it was sent by the browser and can be made up. A home has a whole block of the long
 * addresses, so only the first half of those counts.
 */
export function callerOf(headers: Headers): string {
  const address = headers.get("x-forwarded-for")?.split(",").at(-1)?.trim().toLowerCase();
  if (!address) return "unknown";
  if (!address.includes(":") || address.includes(".")) return address;
  const [start = "", end] = address.split("::");
  const first = start.split(":").filter(Boolean);
  const last = end?.split(":").filter(Boolean) ?? [];
  const missing = Math.max(0, 8 - first.length - last.length);
  return [...first, ...Array(missing).fill("0"), ...last].slice(0, 4).join(":");
}

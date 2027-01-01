// The command on the server runs this file as it is, so it may not import anything of ours.

/** The longest that an address can be. */
export const LONGEST_EMAIL = 254;

/** An email address as we store and compare it, or null if it can't be one. */
export function readEmail(typed: string): string | null {
  const email = typed.trim().normalize("NFC").toLowerCase();
  return email.length <= LONGEST_EMAIL && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : null;
}

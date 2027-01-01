/**
 * Where the app is on the internet, such as https://app.example, for the links that are shared. Null
 * if the setting is missing or wrong. It is never read from a request, because a visitor can write
 * what they want there, and then a class's QR code could lead to another website.
 */
export function appAddress(): string | null {
  const setting = process.env.APP_ADDRESS?.trim() ?? "";
  if (!/^https?:\/\//i.test(setting) || !URL.canParse(setting)) return null;
  return new URL(setting).origin;
}

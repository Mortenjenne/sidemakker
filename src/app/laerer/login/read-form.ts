import * as v from "valibot";

/** Far more than an email, a password and a class. */
const MOST_BYTES = 12_000;

/** What a form on the login page sent, or null. Anyone can send anything, so what is too large is never read. */
export async function readForm<Fields extends v.ObjectEntries>(
  request: Request,
  fields: v.ObjectSchema<Fields, undefined>,
) {
  const size = Number(request.headers.get("content-length") ?? Infinity);
  if (!(size <= MOST_BYTES)) return null;
  const sent = Object.fromEntries(new URLSearchParams(await request.text()));
  const form = v.safeParse(fields, sent, { abortEarly: true });
  return form.success ? form.output : null;
}

/** Where the teacher was on the way to. Each form on the login page passes it on. */
export const ON_THE_WAY = { klasse: v.optional(v.string(), ""), fane: v.optional(v.string()) };

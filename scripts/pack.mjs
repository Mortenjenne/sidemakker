// Finishes the folder that `next build` makes, so it holds the whole app and nothing private.
import { cpSync, readdirSync, realpathSync, rmSync } from "node:fs";
import { join } from "node:path";

const from = join(import.meta.dirname, "..");
const to = join(from, ".next/standalone");

// Next.js copies .env along. Passwords belong on the server, never in what is shipped.
for (const file of readdirSync(to)) if (file.startsWith(".env")) rmSync(join(to, file));

cpSync(join(from, ".next/static"), join(to, ".next/static"), { recursive: true });

// What the show is made of, and a picture of it. Behind the login, because all of /teacher is.
const teacher = "public/teacher";
cpSync(join(from, teacher), join(to, teacher), {
  recursive: true,
  filter: (file) => !file.endsWith(".md"),
});

// For the login page, which Next.js doesn't make.
cpSync(
  join(from, "node_modules/geist/dist/fonts/geist-sans/Geist-Variable.woff2"),
  join(to, "public/geist.woff2"),
);

// What it takes to bring the database up to date, to make the teacher's account and to measure.
cpSync(join(from, "db/migrations"), join(to, "db/migrations"), { recursive: true });
for (const file of [
  "scripts/migrate.mjs",
  "scripts/measure.mjs",
  "scripts/teacher.mjs",
  "scripts/ask-teacher.mjs",
  "src/server/email.ts",
  "src/server/password.ts",
  "src/server/phone.ts",
]) {
  cpSync(join(from, file), join(to, file));
}
// None of them needs another package: `otpauth` has what it uses inside it when it runs on Node.
for (const name of ["postgres", "otpauth", "uqr"]) {
  const copy = join(to, "node_modules", name);
  rmSync(copy, { recursive: true, force: true });
  cpSync(realpathSync(join(from, "node_modules", name)), copy, { recursive: true });
}

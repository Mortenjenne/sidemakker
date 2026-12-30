// Finishes the folder that `next build` makes, so it holds the whole app and nothing private.
import { cpSync, readdirSync, realpathSync, rmSync } from "node:fs";
import { join } from "node:path";

const from = join(import.meta.dirname, "..");
const to = join(from, ".next/standalone");

// Next.js copies .env along. Passwords belong on the server, never in what is shipped.
for (const file of readdirSync(to)) if (file.startsWith(".env")) rmSync(join(to, file));

cpSync(join(from, ".next/static"), join(to, ".next/static"), { recursive: true });

// What it takes to bring the database up to date.
cpSync(join(from, "db/migrations"), join(to, "db/migrations"), { recursive: true });
cpSync(join(from, "scripts/migrate.mjs"), join(to, "scripts/migrate.mjs"));
rmSync(join(to, "node_modules/postgres"), { recursive: true, force: true });
cpSync(realpathSync(join(from, "node_modules/postgres")), join(to, "node_modules/postgres"), {
  recursive: true,
});

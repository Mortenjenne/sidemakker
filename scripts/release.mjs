// Prints the notes for the version in package.json, and fails if the two don't match.
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const NOT_RELEASED = "0.0.0";

export function releaseNotes(changelog, version) {
  if (!/^\d+\.\d+\.\d+$/.test(version ?? "")) throw new Error(`"${version}" is not a version`);

  const [newest] = changelog.split(/^## /m).slice(1);
  if (!newest && version === NOT_RELEASED) return null;

  const newestVersion = newest?.split(/\s/, 1)[0];
  const notes = newest?.split("\n").slice(1).join("\n").trim();
  if (newestVersion !== version) {
    throw new Error(
      `CHANGELOG.md has no notes for ${version}: the newest notes are for ${newestVersion ?? "nothing"}`,
    );
  }
  if (!notes) throw new Error(`CHANGELOG.md has no notes for ${version}`);
  return notes;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const { version } = JSON.parse(readFileSync("package.json", "utf8"));
  console.log(
    releaseNotes(readFileSync("CHANGELOG.md", "utf8"), version) ?? "Nothing released yet.",
  );
}

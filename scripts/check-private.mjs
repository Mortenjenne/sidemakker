// Stops passwords, keys and private words before they reach the public repository.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const PATTERNS = [
  ["a private key", /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
  ["a GitHub token", /\b(gh[pousr]_[A-Za-z0-9]{36}|github_pat_\w{22,})/],
  ["a password in a web address", /\b[a-z][a-z+]*:\/\/[^\s:/@]+:[^\s@/${}<>]+@/i],
  ["a server's IP address", /\b(?!127\.|0\.0\.0\.0)\d{1,3}(\.\d{1,3}){3}\b/],
];

export function parseWords(text) {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim().toLowerCase())
    .filter((line) => line && !line.startsWith("#"));
}

// Never returns the text it found, so a log can't repeat the secret.
export function findPrivate(text, words) {
  return text.split("\n").flatMap((content, index) => {
    const found = PATTERNS.filter(([, pattern]) => pattern.test(content)).map(([what]) => what);
    const lower = content.toLowerCase();
    if (words.some((word) => lower.includes(word))) found.push("a private word");
    return found.map((what) => ({ line: index + 1, what }));
  });
}

const git = (...args) => execFileSync("git", args, { encoding: "utf8", maxBuffer: 1e8 });
const names = (output) => output.split("\0").filter(Boolean);

/** The user's own list, which is only on their computer. */
export const readPrivateWords = () =>
  existsSync(".private-words") ? parseWords(readFileSync(".private-words", "utf8")) : [];

function main() {
  const words = readPrivateWords();
  // For a changed file, what is about to be committed counts, not what is on disk.
  const staged = new Set(names(git("diff", "--cached", "--name-only", "--diff-filter=d", "-z")));
  const files = names(git("ls-files", "-z")).filter((file) => staged.has(file) || existsSync(file));

  const problems = files.flatMap((file) => {
    const text = staged.has(file) ? git("show", `:${file}`) : readFileSync(file, "utf8");
    const inName = findPrivate(file, words).map(({ what }) => `${file}: the name has ${what}`);
    if (text.includes("\0")) return inName;
    return [
      ...inName,
      ...findPrivate(text, words).map(({ line, what }) => `${file}:${line}: ${what}`),
    ];
  });

  if (problems.length > 0) {
    console.error(problems.join("\n"));
    process.exitCode = 1;
    return;
  }
  const list = words.length > 0 ? `${words.length} private words` : "no private word list here";
  console.log(`Nothing private in ${files.length} files (${list}).`);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) main();

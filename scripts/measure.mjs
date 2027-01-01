// Measures a running app the way a class uses it, and shows the numbers next to those from before.
//   node scripts/measure.mjs https://the-app [before.json] [after.json]
//   node scripts/measure.mjs http://the-app --rounds      three rounds, as JSON for speed.mjs
// PLAN_PATH, such as /plan/ABCD2345, measures a real plan as well. It is never written anywhere.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const AT_ONCE = 30;
/** How many times the class opens the page in one round: 150 answers. */
const REPEATS = 5;
const ROUNDS = 3;

/** The time that `share` of all answers were faster than, in whole milliseconds. */
export function slowest(times, share) {
  const sorted = times.toSorted((a, b) => a - b);
  return Math.round(sorted[Math.min(sorted.length - 1, Math.ceil(sorted.length * share) - 1)] ?? 0);
}

async function ask(url, expected) {
  const start = performance.now();
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(10_000), redirect: "manual" });
    const first = performance.now() - start;
    const body = await response.arrayBuffer();
    return { time: first, size: body.byteLength, isError: response.status !== expected };
  } catch {
    return { time: performance.now() - start, size: 0, isError: true };
  }
}

async function askAtOnce(url, expected) {
  const answers = await Promise.all(Array.from({ length: AT_ONCE }, () => ask(url, expected)));
  // A connection is only free a moment after its answer. Without this, 30 new ones are opened.
  await new Promise((resolve) => setTimeout(resolve, 50));
  return answers;
}

/** A whole class opens the page at once, five times. Before that, once to open the connections. */
export async function measurePage(url, expected) {
  await askAtOnce(url, expected);
  const answers = [];
  for (let repeat = 0; repeat < REPEATS; repeat++)
    answers.push(...(await askAtOnce(url, expected)));
  const times = answers.map(({ time }) => time);
  return {
    half: slowest(times, 0.5),
    most: slowest(times, 0.95),
    errors: answers.filter(({ isError }) => isError).length,
    bytes: Math.max(...answers.map(({ size }) => size)),
  };
}

const STUDENT_PAGE = "Student page";
/** Every page that can be opened without a login, and the answer it should give. */
const OPEN_PAGES = [
  ["Start page", "/", 200],
  ["Health check, asks the database", "/health", 200],
  ["Login page", "/laerer", 401],
];
export const PAGES = [...OPEN_PAGES.map(([name]) => name), STUDENT_PAGE];

const pagesAt = (planPath) =>
  planPath ? [...OPEN_PAGES, [STUDENT_PAGE, planPath, 200]] : OPEN_PAGES;

async function measureAll(address, planPath) {
  const now = {};
  for (const [name, path, expected] of pagesAt(planPath))
    now[name] = await measurePage(new URL(path, address).href, expected);
  return now;
}

/** All pages, three times over. One after the other, so they don't slow each other down. */
export async function measureRounds(address, planPath) {
  const pages = {};
  for (let round = 0; round < ROUNDS; round++) {
    for (const [name, numbers] of Object.entries(await measureAll(address, planPath)))
      (pages[name] ??= []).push(numbers);
  }
  return pages;
}

/** True if what is sent is made smaller on the way. The app leaves that to the web server in front. */
export async function isPacked(address) {
  const { headers } = await fetch(address, { headers: { "Accept-Encoding": "gzip" } });
  return headers.has("content-encoding");
}

/** The numbers from before come from a file, so anything but a number is left out. */
const compare = (now, before, unit) =>
  !Number.isFinite(before) ? `${now}${unit}` : `${now}${unit} (${before}${unit})`;

/** A table for people. The numbers in brackets are from the version before. */
export function table(now, before = {}) {
  const rows = Object.entries(now).map(([page, numbers]) => {
    const old = before[page] ?? {};
    return `| ${page} | ${compare(numbers.half, old.half, " ms")} | ${compare(numbers.most, old.most, " ms")} | ${compare(numbers.errors, old.errors, "")} | ${compare(numbers.bytes, old.bytes, " B")} |`;
  });
  return [
    "| Page | Half of the answers within | 95% within | Errors of 150 | Size |",
    "| --- | --- | --- | --- | --- |",
    ...rows,
  ].join("\n");
}

const hasErrors = (numbers) => numbers.some(({ errors }) => errors > 0);
function stop() {
  console.error("Some answers were wrong or never came.");
  process.exit(1);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const [address, option, afterFile] = process.argv.slice(2);
  if (!address) throw new Error("Which address? node scripts/measure.mjs https://the-app");
  const planPath = process.env.PLAN_PATH;

  if (option === "--rounds") {
    const rounds = await measureRounds(address, planPath);
    console.log(JSON.stringify(rounds));
    if (hasErrors(Object.values(rounds).flat())) stop();
    process.exit();
  }

  const now = await measureAll(address, planPath);
  const beforeFile = option;
  const before =
    beforeFile && existsSync(beforeFile) ? JSON.parse(readFileSync(beforeFile, "utf8")) : {};
  if (afterFile) writeFileSync(afterFile, JSON.stringify(now));
  console.log(table(now, before));
  if (address.startsWith("https:") && !(await isPacked(address)))
    console.log(
      "\n**The pages are sent without being packed.** See docs/SERVER.md about the web server.",
    );
  if (hasErrors(Object.values(now))) stop();
}

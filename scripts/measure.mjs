// Measures a running app the way a class uses it, and shows the numbers next to those from before.
//   node scripts/measure.mjs https://the-app [before.json] [after.json]
// PLAN_PATH, such as /plan/ABCD2345, measures a real plan as well. It is never written anywhere.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const AT_ONCE = 30;
const ROUNDS = 5;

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

/** A whole class opens the page at once, five times. The first visit only wakes things up. */
export async function measurePage(url, expected) {
  await ask(url, expected);
  const answers = [];
  for (let round = 0; round < ROUNDS; round++) {
    answers.push(...(await Promise.all(Array.from({ length: AT_ONCE }, () => ask(url, expected)))));
  }
  const times = answers.map(({ time }) => time);
  return {
    half: slowest(times, 0.5),
    most: slowest(times, 0.95),
    errors: answers.filter(({ isError }) => isError).length,
    bytes: Math.max(...answers.map(({ size }) => size)),
  };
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

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const [address, beforeFile, afterFile] = process.argv.slice(2);
  if (!address) throw new Error("Which address? node scripts/measure.mjs https://the-app");
  const at = (path) => new URL(path, address).href;

  const now = {
    "Start page": await measurePage(at("/"), 200),
    "Health check, asks the database": await measurePage(at("/health"), 200),
  };
  if (process.env.PLAN_PATH)
    now["Student page"] = await measurePage(at(process.env.PLAN_PATH), 200);

  const before =
    beforeFile && existsSync(beforeFile) ? JSON.parse(readFileSync(beforeFile, "utf8")) : {};
  if (afterFile) writeFileSync(afterFile, JSON.stringify(now));
  console.log(table(now, before));
  if (Object.values(now).some(({ errors }) => errors > 0)) {
    console.error("Some answers were wrong or never came.");
    process.exitCode = 1;
  }
}

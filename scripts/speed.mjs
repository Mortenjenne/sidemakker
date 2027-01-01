// Judges two measurements from the server, and keeps one issue about the pages that are too slow.
//   node scripts/speed.mjs first.json second.json
// GOAL is in milliseconds. RUN_URL is where the numbers can be seen. Needs `gh`.
import { execFileSync } from "node:child_process";
import { appendFileSync, readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { PAGES } from "./measure.mjs";

/** From docs/TECH.md: 95% of the answers leave the server within this many milliseconds. */
const GOAL = 200;
const LABEL = "too-slow";

const isGoodRound = (round) =>
  Number.isFinite(round?.half) && Number.isFinite(round.most) && round.errors === 0;

function fail(why) {
  throw new Error(`The measurement can't be used: ${why}`);
}

/** What the server sent ends up in public, so only the pages we know and real numbers get through. */
export function readNumbers(text) {
  let pages;
  try {
    pages = JSON.parse(text);
  } catch {
    fail("it isn't JSON");
  }
  const names = Object.keys(pages ?? {});
  if (names.length !== PAGES.length || !PAGES.every((page) => names.includes(page)))
    fail("the pages are not the ones we measure");
  for (const page of PAGES) {
    const rounds = pages[page];
    if (!Array.isArray(rounds) || rounds.length === 0 || !rounds.every(isGoodRound))
      fail(`${page} has wrong answers or odd numbers`);
  }
  return pages;
}

/** A page is too slow when it misses the goal in every measurement. One miss can be bad luck. */
export function judge(measurements, goal) {
  const misses = (page) =>
    measurements.filter((pages) => pages[page].some(({ most }) => most > goal)).length;
  const slow = PAGES.filter((page) => misses(page) === measurements.length);

  const verdict = (page) => {
    if (slow.includes(page)) return "Too slow";
    return misses(page) > 0 ? "Only missed once" : "Yes";
  };
  const times = (rounds) =>
    `${rounds.map(({ most }) => (most > goal ? `**${most}**` : most)).join(", ")} ms`;
  const rows = PAGES.map((page) => {
    const cells = measurements.map((pages) => times(pages[page]));
    return `| ${[page, ...cells, `${goal} ms`, verdict(page)].join(" | ")} |`;
  });
  const text = [
    "95% of the answers within, measured on the server with 30 at once, for each round:",
    "",
    "| Page | First time | A minute later | Goal | Fast enough |",
    "| --- | --- | --- | --- | --- |",
    ...rows,
  ].join("\n");
  return { slow, isMet: PAGES.every((page) => misses(page) === 0), text };
}

/** Opens, adds to or closes the one issue. A goal that was missed once changes nothing. Like "Red night", but it doesn't stop other work. */
export function lookAfterIssue({ slow, isMet, text }, runUrl, gh) {
  const list = ["--label", LABEL, "--state", "open", "--json", "number"];
  const issue = gh("issue", "list", ...list, "--jq", ".[0].number // empty").trim();
  const body = `${text}\n\n${runUrl}`;

  if (slow.length === 0) {
    if (issue && isMet) gh("issue", "close", issue, "--comment", `Fast enough again.\n\n${body}`);
  } else if (issue) {
    gh("issue", "comment", issue, "--body", body);
  } else {
    gh("issue", "create", "--title", "Too slow on the server", "--label", LABEL, "--body", body);
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const files = process.argv.slice(2);
  if (files.length !== 2) throw new Error("Two measurements are needed");
  const goal = Number(process.env.GOAL || GOAL);
  if (!(goal > 0)) throw new Error("GOAL must be a number of milliseconds");

  const result = judge(
    files.map((file) => readNumbers(readFileSync(file, "utf8"))),
    goal,
  );
  console.log(result.text);
  if (process.env.GITHUB_STEP_SUMMARY)
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, `${result.text}\n`);
  lookAfterIssue(result, process.env.RUN_URL ?? "", (...args) =>
    execFileSync("gh", args, { encoding: "utf8" }),
  );
}

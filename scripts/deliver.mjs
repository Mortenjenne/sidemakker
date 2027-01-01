// Takes a finished branch through the pull request and the gate to main, and moves its card:
//   pnpm deliver --reviewed COMMIT --text FILE
//   pnpm deliver 61 63 --title "..." --reviewed COMMIT --text FILE     for a branch with two tickets
// COMMIT is the last one the reviewers saw. FILE is the text of the pull request, after the template.
// If it stops, fix what it says and run it again: it goes on from there. Needs the user's own `gh`.
import { readFileSync } from "node:fs";
import { setTimeout } from "node:timers/promises";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { moveCard } from "./card.mjs";
import { commandsIn, runAsCommand, stop, stopOnRedNight, stopOnUnsavedWork } from "./route.mjs";

const SECONDS_BETWEEN = 15;
/** The gate may take five minutes, and can have to wait for a machine first. */
const MOST_LOOKS = (20 * 60) / SECONDS_BETWEEN;
/** How many times main may move while we wait. */
const MOST_ROUNDS = 5;
/** GitHub's own number for GitHub Actions. Nothing else may say that the gate is green. */
const ACTIONS = 15368;
/** Words that would close the ticket at the merge, before it has been tried. */
const CLOSES =
  /\b(?:close[sd]?|fix(?:e[sd])?|resolve[sd]?)\b:?\s+(?:[\w./-]*#|https?:\/\/\S*\/issues\/)\d/i;
/** "Part of" instead, so the ticket stays open until the user has tried it. */
function stopIfItCloses({ title, body }) {
  if ([title, body].some((words) => CLOSES.test(words)))
    stop('Write "Part of", or GitHub closes the ticket before it is tried.');
}

/** True if main is all that came after the review, and git could bring it in without any help. */
function isOnlyMainSince(git, reviewed, head) {
  const added = git("rev-list", "--first-parent", "--parents", `${reviewed}..${head}`);
  let newest = head;
  for (const line of added.split("\n").filter(Boolean)) {
    const [commit, before, main, ...more] = line.split(" ");
    if (commit !== newest || !main || more.length > 0) return false;
    if (git("merge-base", main, "origin/main") !== main) return false;
    // Another result than git's own means that someone changed something in the merge.
    let own;
    try {
      own = git("merge-tree", "--write-tree", before, main);
    } catch {
      return false;
    }
    if (own !== git("rev-parse", `${commit}^{tree}`)) return false;
    newest = before;
  }
  return newest === reviewed;
}

async function waitForGate(gh, commit, sleep, say) {
  say(`Waiting for the gate on ${commit.slice(0, 7)}.`);
  for (let look = 0; look < MOST_LOOKS; look++) {
    const { check_runs: runs } = JSON.parse(
      gh("api", `repos/{owner}/{repo}/commits/${commit}/check-runs?check_name=gate&filter=latest`),
    );
    const own = runs.filter(({ app }) => app.id === ACTIONS);
    if (own.length > 0 && own.every(({ status }) => status === "completed")) {
      if (own.every(({ conclusion }) => conclusion === "success")) return;
      stop(`The gate is red: ${own[0].html_url}`);
    }
    await sleep(SECONDS_BETWEEN * 1_000);
  }
  stop("The gate didn't answer in time. Run this again to go on waiting.");
}

const FIELDS =
  "number,state,headRefOid,title,body,isDraft,isCrossRepository,baseRefName,labels,url";

/** The branch's newest pull request, or undefined. Anyone can have a branch of that name in a copy. */
function pullRequestOf(gh, branch) {
  const list = ["--head", branch, "--state", "all", "--limit", "100", "--json", FIELDS];
  return JSON.parse(gh("pr", "list", ...list)).find((request) => !request.isCrossRepository);
}

function readyText(text, tickets) {
  if (!text?.trim())
    stop("Write the text of the pull request in a file, after the template, and add --text FILE.");
  const parts = tickets.filter((ticket) => !new RegExp(`Part of #${ticket}\\b`, "i").test(text));
  return [...parts.map((ticket) => `Part of #${ticket}`), text.trim()].join("\n\n");
}

function checkPullRequest({ isDraft, baseRefName, title, body }) {
  if (baseRefName !== "main") stop("The pull request isn't for main.");
  if (isDraft) stop("The pull request is a draft.");
  stopIfItCloses({ title, body });
}

/** The branch, its tickets and where it is, or the reason why it can't be delivered. */
function readBranch(git, tickets) {
  const branch = git("branch", "--show-current");
  if (!branch || branch === "main") stop("Go to the ticket's branch first.");
  stopOnUnsavedWork(git);
  const [, own] = /^ticket-(\d+)$/.exec(branch) ?? [];
  const all = tickets.length === 0 && own ? [own] : tickets;
  if (all.length === 0 || !all.every((ticket) => /^[1-9]\d*$/.test(ticket)))
    stop("Which ticket is this? Write its number: pnpm deliver 26 …");
  return { branch, tickets: all };
}

/** Gives a check that stops when the branch holds anything that the reviewers haven't seen. */
function reviewCheck(git, reviewed) {
  if (!/^[0-9a-f]{7,40}$/.test(reviewed ?? ""))
    stop("Which commit did the reviewers see last? Add --reviewed COMMIT.");
  const seen = git("rev-parse", "--verify", `${reviewed}^{commit}`);
  return () => {
    if (!isOnlyMainSince(git, seen, headOf(git)))
      stop(`Something has changed since ${reviewed} was reviewed. Have it reviewed again.`);
  };
}

/** The title and the text of a new pull request. */
function writeRequest(gh, tickets, { title, text }) {
  const body = readyText(text, tickets);
  if (!title && tickets.length > 1) stop("A branch with more than one ticket needs --title.");
  const ready = {
    title: title || JSON.parse(gh("issue", "view", tickets[0], "--json", "title")).title,
    body,
  };
  stopIfItCloses(ready);
  return ready;
}

function stopIfRed(gh, request) {
  if (!request?.labels.some(({ name }) => name === "fixes-red-night")) stopOnRedNight(gh);
}

const isOpen = (request) => request?.state === "OPEN";

export async function deliver({ tickets: written = [], reviewed, ...words }, tools) {
  const { git, gh, say, sleep } = tools;
  const { branch, tickets } = readBranch(git, written);
  git("fetch", "--prune", "origin");
  const before = pullRequestOf(gh, branch);
  if (before?.state === "MERGED" && before.headRefOid === headOf(git))
    return finish(before, { branch, tickets }, tools);

  const stopIfNotReviewed = reviewCheck(git, reviewed);
  stopIfNotReviewed();
  stopIfRed(gh, isOpen(before) ? before : undefined);
  if (isOpen(before)) checkPullRequest(before);
  const fresh = isOpen(before) ? null : writeRequest(gh, tickets, words);

  for (let round = 0; round < MOST_ROUNDS; round++) {
    bringInMain(git);
    stopIfNotReviewed();
    const commit = headOf(git);
    git("push", "--set-upstream", "origin", branch);
    if (fresh && round === 0) {
      const { title, body } = fresh;
      say(gh("pr", "create", "--base", "main", "--head", branch, "--title", title, "--body", body));
    }
    await waitForGate(gh, commit, sleep, say);

    git("fetch", "origin");
    if (hasNewest(git, commit)) {
      merge(gh, branch, commit);
      return finish(pullRequestOf(gh, branch), { branch, tickets }, tools);
    }
    say("Main has moved, so the gate has to run again.");
  }
  stop("Main keeps moving. Try again in a while.");
}

function merge(gh, branch, commit) {
  // Asked again, because an old green gate doesn't know about a new red night.
  const request = pullRequestOf(gh, branch);
  checkPullRequest(request);
  stopIfRed(gh, request);
  // GitHub refuses if the branch has changed since, or if main has moved.
  gh("pr", "merge", String(request.number), "--squash", "--match-head-commit", commit);
  if (pullRequestOf(gh, branch).state !== "MERGED")
    stop(`GitHub hasn't merged it yet: ${request.url}`);
}

const headOf = (git) => git("rev-parse", "HEAD");
const hasNewest = (git, commit) =>
  git("merge-base", "origin/main", commit) === git("rev-parse", "origin/main");

function bringInMain(git) {
  if (hasNewest(git, "HEAD")) return;
  try {
    git("merge", "--no-edit", "origin/main");
  } catch {
    git("merge", "--abort");
    stop("Main has changed the same lines. Bring it in by hand, and have that reviewed.");
  }
}

/** After the merge. Everything here can be done twice. */
function finish({ url }, { branch, tickets }, { git, move, say }) {
  say(`Merged: ${url}`);
  for (const ticket of tickets) move(ticket, "Measure");
  git("fetch", "--prune", "origin");
  const email = git("log", "-1", "--format=%ae", "origin/main");
  try {
    git("switch", "main");
    git("merge", "--ff-only", "origin/main");
    // Its work is on main as one commit, so git can't see that it is merged. GitHub has said so.
    git("branch", "--delete", "--force", branch);
  } catch (error) {
    say(`The branch ${branch} is still here. ${error.message}`);
  }
  if (!email.endsWith("@users.noreply.github.com"))
    stop("The newest commit on main shows a private email address. Merge nothing more.");
  say(`In Measure, for the user to try: ${tickets.join(", ")}.`);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href)
  await runAsCommand(async () => {
    const { values, positionals } = parseArgs({
      allowPositionals: true,
      options: {
        reviewed: { type: "string" },
        title: { type: "string" },
        text: { type: "string" },
      },
    });
    const text = values.text && readFileSync(values.text, "utf8");
    const tools = { ...commandsIn(process.cwd()), move: moveCard, sleep: setTimeout };
    await deliver({ ...values, text, tickets: positionals }, tools);
  });

// Takes a finished branch through the pull request and the gate to main, and moves its card:
//   pnpm deliver --reviewed COMMIT --text FILE
//   pnpm deliver 61 63 --title "..." --reviewed COMMIT --text FILE     when the user wants two on one
// COMMIT is the last one that was checked, by the reviewers or after their review. FILE is the text
// of the pull request, after the template.
// If it stops, fix what it says and run it again: it goes on from there. Needs the user's own `gh`.
import { readFileSync } from "node:fs";
import { setTimeout } from "node:timers/promises";
import { pathToFileURL } from "node:url";
import { parseArgs } from "node:util";
import { moveCard } from "./card.mjs";
import { findPrivate, readPrivateWords } from "./check-private.mjs";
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
/** Stops at words that don't belong in public, or that would close the ticket. */
function checkWords({ title, body }, privateWords) {
  // "Part of" instead, so the ticket stays open until the user has tried it.
  if ([title, body].some((words) => CLOSES.test(words)))
    stop('Write "Part of", or GitHub closes the ticket before it is tried.');
  const found = findPrivate(`${title}\n${body}`, privateWords);
  // The word itself is not repeated, because this can end up in a log.
  if (found.length > 0) stop(`The title or the text has ${found[0].what}. Everyone can read it.`);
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
    // A new label starts the gate again for the same commit, and then only the newest run counts.
    const [newest] = runs.filter(({ app }) => app.id === ACTIONS).toSorted((x, y) => y.id - x.id);
    if (newest?.status === "completed") {
      if (newest.conclusion === "success") return;
      stop(`The gate is red: ${newest.html_url}`);
    }
    await sleep(SECONDS_BETWEEN * 1_000);
  }
  stop("The gate didn't answer in time. Run this again to go on waiting.");
}

/**
 * The branch's newest pull request, or undefined. Asked for with our own name in front, because
 * anyone can have a branch with the same name in their copy.
 */
function pullRequestOf(gh, branch) {
  const query = `head={owner}:${encodeURIComponent(branch)}&state=all&per_page=1`;
  const [found] = JSON.parse(gh("api", `repos/{owner}/{repo}/pulls?${query}`));
  return (
    found && {
      number: found.number,
      url: found.html_url,
      isOpen: found.state === "open",
      isMerged: found.merged_at !== null,
      isDraft: found.draft,
      head: found.head.sha,
      base: found.base.ref,
      labels: found.labels.map(({ name }) => name),
      title: found.title,
      body: found.body ?? "",
    }
  );
}

function readyText(text, tickets) {
  if (!text?.trim())
    stop("Write the text of the pull request in a file, after the template, and add --text FILE.");
  const parts = tickets.filter((ticket) => !new RegExp(`Part of #${ticket}\\b`, "i").test(text));
  return [...parts.map((ticket) => `Part of #${ticket}`), text.trim()].join("\n\n");
}

function checkPullRequest(request, privateWords) {
  if (!request?.isOpen) stop("The pull request is gone. Run this again to open a new one.");
  if (request.base !== "main") stop("The pull request isn't for main.");
  if (request.isDraft) stop("The pull request is a draft.");
  checkWords(request, privateWords);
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
    stop("Which commit was checked last? Add --reviewed COMMIT.");
  const seen = git("rev-parse", "--verify", `${reviewed}^{commit}`);
  return () => {
    if (!isOnlyMainSince(git, seen, headOf(git)))
      stop(
        `Something has changed since ${reviewed} was reviewed. Check it, and give the newest commit.`,
      );
  };
}

/** The title and the text of a new pull request. */
function newWords(issues, tickets, { title, text }) {
  const body = readyText(text, tickets);
  if (!title && tickets.length > 1) stop("A branch with more than one ticket needs --title.");
  return { title: title || issues[0].title, body };
}

/** What is written now replaces what the open pull request says. It becomes the text on main. */
function betterWords(request, tickets, { title, text }) {
  return {
    title: title || request.title,
    body: readyText(text ?? request.body, tickets),
  };
}

const RED_FIX = "fixes-red-night";

/** Opens the pull request, or gives the open one the newest words. */
function writeRequest(gh, open, branch, { title, body, isRedFix }) {
  const words = ["--title", title, "--body", body];
  if (!open) {
    const label = isRedFix ? ["--label", RED_FIX] : [];
    return gh("pr", "create", "--base", "main", "--head", branch, ...words, ...label);
  }
  if (title !== open.title || body !== open.body) gh("pr", "edit", String(open.number), ...words);
  return open.url;
}

export async function deliver({ tickets: written = [], reviewed, ...words }, tools) {
  const { git, gh, say, sleep, privateWords } = tools;
  const { branch, tickets } = readBranch(git, written);
  git("fetch", "--prune", "origin");
  const before = pullRequestOf(gh, branch);
  if (before?.isMerged && before.head === headOf(git))
    return finish(before, { branch, tickets }, tools);

  const stopIfNotReviewed = reviewCheck(git, reviewed);
  stopIfNotReviewed();
  const open = before?.isOpen ? before : undefined;
  const issues = tickets.map((ticket) =>
    JSON.parse(gh("issue", "view", ticket, "--json", "title,labels")),
  );
  const isRedFix = issues.some(({ labels }) => labels.some(({ name }) => name === "red-night"));
  if (!isRedFix && !open?.labels.includes(RED_FIX)) stopOnRedNight(gh);
  const ready = open ? betterWords(open, tickets, words) : newWords(issues, tickets, words);
  checkWords(ready, privateWords);
  if (open) checkPullRequest({ ...open, ...ready }, privateWords);

  for (let round = 0; round < MOST_ROUNDS; round++) {
    bringInMain(git);
    stopIfNotReviewed();
    const commit = headOf(git);
    git("push", "--set-upstream", "origin", branch);
    if (round === 0) say(writeRequest(gh, open, branch, { ...ready, isRedFix }));
    await waitForGate(gh, commit, sleep, say);

    git("fetch", "origin");
    if (hasNewest(git, commit))
      return finish(merge(branch, commit, tools), { branch, tickets }, tools);
    say("Main has moved, so the gate has to run again.");
  }
  stop("Main keeps moving. Try again in a while.");
}

/** Gives the pull request as it is after the merge. */
function merge(branch, commit, { gh, privateWords }) {
  const request = pullRequestOf(gh, branch);
  checkPullRequest(request, privateWords);
  // Asked again, because an old green gate doesn't know about a new red night.
  if (!request.labels.includes(RED_FIX)) stopOnRedNight(gh);
  const { number, title, body } = request;
  // The words are the ones just checked. GitHub could otherwise take them from the commits. It
  // refuses if the branch has changed since, or if main has moved.
  const words = ["--subject", `${title} (#${number})`, "--body", body];
  gh("pr", "merge", String(number), "--squash", "--match-head-commit", commit, ...words);
  const after = pullRequestOf(gh, branch);
  if (!after?.isMerged) stop(`GitHub hasn't merged it yet: ${request.url}`);
  return after;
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
    stop("Main has changed the same lines. Bring it in by hand, and check the result.");
  }
}

/** After the merge. Everything here can be done twice. */
function finish({ url, head }, { branch, tickets }, { git, move, say }) {
  say(`Merged: ${url}`);
  for (const ticket of tickets) move(ticket, "Measure");
  git("fetch", "--prune", "origin");
  const email = git("log", "-1", "--format=%ae", "origin/main");
  try {
    // Someone may have gone on working while we waited.
    if (git("rev-parse", `refs/heads/${branch}`) !== head) stop("It has work that isn't on main.");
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
    const tools = {
      ...commandsIn(process.cwd()),
      move: moveCard,
      sleep: setTimeout,
      privateWords: readPrivateWords(),
    };
    await deliver({ ...values, text, tickets: positionals }, tools);
  });

// Starts a ticket, or goes on with it: pnpm workon 26
// Makes its branch from the newest main and moves its card. Needs the user's own `gh` login.
import { pathToFileURL } from "node:url";
import { MOST_IN_PROGRESS, moveCard, readCards } from "./card.mjs";
import { commandsIn, runAsCommand, stop, stopOnRedNight, stopOnUnsavedWork } from "./route.mjs";

/** Agreed in docs/QUALITY.md: no new ticket starts while this many wait for the user to try them. */
const MOST_WAITING = 3;

const names = (cards) => cards.map(({ ticket, title }) => ticket ?? title).join(", ");

/** Everything is asked before anything is changed. */
export function workon(ticket, { git, gh, cardsNow, move, say }) {
  if (!/^[1-9]\d*$/.test(ticket ?? "")) stop("Write the ticket's number: pnpm workon 26");
  const number = Number(ticket);
  stopOnUnsavedWork(git);

  const issue = JSON.parse(gh("issue", "view", ticket, "--json", "state,title,labels"));
  if (issue.state !== "OPEN") stop(`Ticket ${ticket} is closed.`);
  if (!issue.labels.some(({ name }) => name === "red-night")) stopOnRedNight(gh);

  const cards = cardsNow();
  const isStarted = cards.some((card) => card.ticket === number && card.status === "In progress");
  if (!isStarted) {
    const others = (column) =>
      cards.filter(({ ticket: other, status }) => status === column && other !== number);
    const busy = others("In progress");
    if (busy.length >= MOST_IN_PROGRESS)
      stop(`Finish something first. In progress already: ${names(busy)}.`);
    const waiting = others("Measure");
    if (waiting.length >= MOST_WAITING)
      stop(`Try one of these first, and close it if it is good: ${names(waiting)}.`);

    // A ticket is built when it is on main, also if the user hasn't tried it yet.
    const isBuilt = ({ number: other, state }) =>
      state === "closed" ||
      cards.some((card) => card.ticket === other && ["Measure", "Done"].includes(card.status));
    const blockers = JSON.parse(
      gh("api", `repos/{owner}/{repo}/issues/${ticket}/dependencies/blocked_by`),
    );
    const missing = blockers.filter((blocker) => !isBuilt(blocker));
    if (missing.length > 0)
      stop(`It waits for ${missing.map(({ number: other }) => other).join(", ")}.`);
  }

  const branch = `ticket-${ticket}`;
  git("fetch", "--prune", "origin");
  const has = (ref) => git("for-each-ref", "--format=%(refname)", ref) !== "";
  if (has(`refs/heads/${branch}`)) git("switch", branch);
  else if (has(`refs/remotes/origin/${branch}`)) git("switch", "--track", `origin/${branch}`);
  else git("switch", "--no-track", "--create", branch, "origin/main");
  move(ticket, "In progress");
  say(`Ticket ${ticket}, "${issue.title}", is in progress on the branch ${branch}.`);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href)
  await runAsCommand(() =>
    workon(process.argv[2], { ...commandsIn(process.cwd()), cardsNow: readCards, move: moveCard }),
  );

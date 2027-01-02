// Moves a ticket's card on the board: pnpm card 20 "In progress". Adds the card if it is missing.
// Without a ticket, it gives every open issue that has no card one in Backlog: pnpm card
// Needs the user's own `gh` login, so it doesn't work in the cloud.
import { pathToFileURL } from "node:url";
import { commandsIn, runAsCommand, stop } from "./route.mjs";

const OWNER = "Mortenjenne";
const BOARD = "5";
/** Agreed in docs/QUALITY.md. */
const MOST_IN_PROGRESS = 2;
const REPOSITORY = "https://github.com/Mortenjenne/sidemakker";

const { gh } = commandsIn(process.cwd());
const ask = (...args) => JSON.parse(gh(...args, "--format", "json"));

/** Every card: the number of its ticket, if it has one, its title and its column. */
export function readCards() {
  const { items } = ask("project", "item-list", BOARD, "--owner", OWNER, "--limit", "1000");
  return items.map(({ content, title, status }) => ({ ticket: content.number, title, status }));
}

/** Stops when two others are in progress already. */
export function stopIfTooMany(cards, ticket) {
  const others = cards.filter(
    (card) => card.status === "In progress" && card.ticket !== Number(ticket),
  );
  if (others.length < MOST_IN_PROGRESS) return;
  const names = others.map((card) => card.ticket ?? card.title).join(" and ");
  stop(`Finish something first. In progress already: ${names}.`);
}

/** Gives the column's name. */
export function moveCard(ticket, column) {
  const { fields } = ask("project", "field-list", BOARD, "--owner", OWNER);
  const status = fields.find(({ name }) => name === "Status");
  const option = status.options.find(({ name }) => name.toLowerCase() === column.toLowerCase());
  if (!option) stop(`The columns are: ${status.options.map(({ name }) => name).join(", ")}.`);
  if (option.name === "In progress") stopIfTooMany(readCards(), ticket);

  const { id: board } = ask("project", "view", BOARD, "--owner", OWNER);
  // Adding a card that is already there changes nothing, and gives its id.
  const url = `${REPOSITORY}/issues/${ticket}`;
  const { id: card } = ask("project", "item-add", BOARD, "--owner", OWNER, "--url", url);
  const move = ["--project-id", board, "--id", card, "--field-id", status.id];
  ask("project", "item-edit", ...move, "--single-select-option-id", option.id);
  return option.name;
}

/** Us, and the workflows that open an issue about a red night or a slow page. */
const OUR_OWN = [OWNER, "app/github-actions"];

/**
 * Gives open issues without a card one in Backlog. GitHub's own workflows can't reach the board, and
 * a card is easily forgotten. Anyone can open an issue, so those by others are left out.
 */
export function addMissingCards(cards, tools) {
  const open = JSON.parse(
    tools.gh("issue", "list", "--state", "open", "--limit", "1000", "--json", "number,author"),
  );
  const missing = open.filter(
    ({ number, author }) =>
      OUR_OWN.includes(author.login) && !cards.some(({ ticket }) => ticket === number),
  );
  for (const { number } of missing) tools.move(String(number), "Backlog");
  if (missing.length > 0)
    tools.say(`New on the board, in Backlog: ${missing.map(({ number }) => number).join(", ")}.`);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href)
  await runAsCommand(() => {
    const [ticket, column] = process.argv.slice(2);
    if (ticket === undefined)
      return addMissingCards(readCards(), { ...commandsIn(process.cwd()), move: moveCard });
    if (!/^\d+$/.test(ticket ?? "") || !column)
      stop('Write the ticket and the column, for example: pnpm card 20 "In progress"');
    console.log(`Ticket ${ticket} is in ${moveCard(ticket, column)}.`);
  });

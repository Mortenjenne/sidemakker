// Moves a ticket's card on the board: pnpm card 20 "In progress". Adds the card if it is missing.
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

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href)
  await runAsCommand(() => {
    const [ticket, column] = process.argv.slice(2);
    if (!/^\d+$/.test(ticket ?? "") || !column)
      stop('Write the ticket and the column, for example: pnpm card 20 "In progress"');
    console.log(`Ticket ${ticket} is in ${moveCard(ticket, column)}.`);
  });

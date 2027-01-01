// Moves a ticket's card on the board: pnpm card 20 "In progress". Adds the card if it is missing.
// Needs the user's own `gh` login, so it doesn't work in the cloud.
import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";

const OWNER = "Mortenjenne";
const BOARD = "5";
/** Agreed in docs/QUALITY.md. */
export const MOST_IN_PROGRESS = 2;
const REPOSITORY = "https://github.com/Mortenjenne/sidemakker";

const ask = (...args) =>
  JSON.parse(execFileSync("gh", [...args, "--format", "json"], { encoding: "utf8" }));

/** Every card: the number of its ticket, if it has one, its title and its column. */
export function readCards() {
  const { items } = ask("project", "item-list", BOARD, "--owner", OWNER, "--limit", "1000");
  return items.map(({ content, title, status }) => ({ ticket: content.number, title, status }));
}

/** Throws with a message for people when the card can't be moved. Gives the column's name. */
export function moveCard(ticket, column) {
  const { fields } = ask("project", "field-list", BOARD, "--owner", OWNER);
  const status = fields.find(({ name }) => name === "Status");
  const option = status.options.find(({ name }) => name.toLowerCase() === column.toLowerCase());
  if (!option)
    throw new Error(`The columns are: ${status.options.map(({ name }) => name).join(", ")}.`);

  if (option.name === "In progress") {
    const others = readCards().filter(
      (card) => card.status === option.name && card.ticket !== Number(ticket),
    );
    if (others.length >= MOST_IN_PROGRESS) {
      const names = others.map((card) => card.ticket ?? card.title).join(" and ");
      throw new Error(`Finish something first. In progress already: ${names}.`);
    }
  }

  const { id: board } = ask("project", "view", BOARD, "--owner", OWNER);
  // Adding a card that is already there changes nothing, and gives its id.
  const url = `${REPOSITORY}/issues/${ticket}`;
  const { id: card } = ask("project", "item-add", BOARD, "--owner", OWNER, "--url", url);
  const move = ["--project-id", board, "--id", card, "--field-id", status.id];
  ask("project", "item-edit", ...move, "--single-select-option-id", option.id);
  return option.name;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const [ticket, column] = process.argv.slice(2);
  try {
    if (!/^\d+$/.test(ticket ?? "") || !column)
      throw new Error('Write the ticket and the column, for example: pnpm card 20 "In progress"');
    console.log(`Ticket ${ticket} is in ${moveCard(ticket, column)}.`);
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }
}

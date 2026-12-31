// Moves a ticket's card on the board: pnpm card 20 "In progress". Adds the card if it is missing.
// Needs the user's own `gh` login, so it doesn't work in the cloud.
import { execFileSync } from "node:child_process";

const OWNER = "Mortenjenne";
const BOARD = "5";
/** Agreed in docs/QUALITY.md. */
const MOST_IN_PROGRESS = 2;
const REPOSITORY = "https://github.com/Mortenjenne/sidemakker";

const gh = (...args) =>
  JSON.parse(execFileSync("gh", [...args, "--format", "json"], { encoding: "utf8" }));

const [ticket, column] = process.argv.slice(2);
if (!/^\d+$/.test(ticket ?? "") || !column) {
  console.error('Write the ticket and the column, for example: pnpm card 20 "In progress"');
  process.exit(1);
}

const { fields } = gh("project", "field-list", BOARD, "--owner", OWNER);
const status = fields.find(({ name }) => name === "Status");
const option = status.options.find(({ name }) => name.toLowerCase() === column.toLowerCase());
if (!option) {
  console.error(`The columns are: ${status.options.map(({ name }) => name).join(", ")}.`);
  process.exit(1);
}

if (option.name === "In progress") {
  const { items } = gh("project", "item-list", BOARD, "--owner", OWNER, "--limit", "1000");
  const others = items.filter(
    (item) => item.status === option.name && item.content.number !== Number(ticket),
  );
  if (others.length >= MOST_IN_PROGRESS) {
    const names = others.map((item) => item.content.number ?? item.title).join(" and ");
    console.error(`Finish something first. In progress already: ${names}.`);
    process.exit(1);
  }
}

const { id: board } = gh("project", "view", BOARD, "--owner", OWNER);
// Adding a card that is already there changes nothing, and gives its id.
const url = `${REPOSITORY}/issues/${ticket}`;
const { id: card } = gh("project", "item-add", BOARD, "--owner", OWNER, "--url", url);
const move = ["--project-id", board, "--id", card, "--field-id", status.id];
gh("project", "item-edit", ...move, "--single-select-option-id", option.id);
console.log(`Ticket ${ticket} is in ${option.name}.`);

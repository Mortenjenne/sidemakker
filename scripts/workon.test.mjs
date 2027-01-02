import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { madeUpProject } from "./made-up-github.mjs";
import { workon } from "./workon.mjs";

const by = (number, login) => ({ number, author: { login } });
const card = (ticket, status) => ({ ticket, status, title: `Ticket ${ticket}` });

test("a ticket starts on its own branch from the newest main, and its card moves", (t) => {
  const { tools, git, moved, moveMain } = madeUpProject(t);
  moveMain("newer");
  workon("26", tools);
  assert.equal(git("branch", "--show-current"), "ticket-26");
  assert.equal(git("rev-parse", "HEAD"), git("rev-parse", "origin/main"));
  assert.deepEqual(moved, ["26 In progress"]);
});

test("a ticket that was started before goes on where it was, here or on GitHub", (t) => {
  const { tools, git, commit, hub } = madeUpProject(t);
  workon("26", tools);
  const mine = commit("half");
  git("push", "--quiet", "origin", "ticket-26");
  git("switch", "--quiet", "main");
  // The limits are for new tickets.
  hub.cards = [card(26, "In progress"), card(1, "Measure"), card(2, "Measure"), card(3, "Measure")];
  workon("26", tools);
  assert.equal(git("rev-parse", "HEAD"), mine);

  git("switch", "--quiet", "main");
  git("branch", "--quiet", "-D", "ticket-26");
  workon("26", tools);
  assert.equal(git("rev-parse", "HEAD"), mine);
});

test("a ticket may wait for one that is on main and not tried yet", (t) => {
  const { tools, hub, moved } = madeUpProject(t);
  hub.blockers = [
    { number: 25, state: "open" },
    { number: 24, state: "closed" },
  ];
  hub.cards = [card(25, "Measure")];
  workon("26", tools);
  assert.deepEqual(moved, ["26 In progress"]);
});

test("it says why a ticket can't start, and changes nothing", (t) => {
  const { tools, git, hub, moved } = madeUpProject(t);
  const normal = { ...hub };
  const reasons = [
    [{ redNight: true }, /Fix 99 first/],
    [{ issue: { ...hub.issue, state: "CLOSED" } }, /is closed/],
    [{ cards: [card(1, "In progress"), card(2, "In progress")] }, /In progress already: 1 and 2/],
    [{ cards: [card(1, "Measure"), card(2, "Measure"), card(3, "Measure")] }, /1, 2, 3/],
    [{ blockers: [{ number: 25, state: "open" }], cards: [card(25, "Ready")] }, /waits for 25/],
  ];
  for (const [change, why] of reasons) {
    Object.assign(hub, { cards: [] }, normal, change);
    assert.throws(() => workon("26", tools), why);
  }
  Object.assign(hub, { cards: [] }, normal);
  for (const wrong of [undefined, "", "abc", "0", "26; id", "--help"])
    assert.throws(() => workon(wrong, tools), /Write the ticket's number/);
  writeFileSync(join(git("rev-parse", "--show-toplevel"), "unsaved"), "");
  assert.throws(() => workon("26", tools), /unsaved work/);
  assert.equal(git("branch", "--show-current"), "main");
  assert.deepEqual(moved, []);
});

test("issues without a card get one, also those that GitHub opened by itself", (t) => {
  const { tools, hub, moved } = madeUpProject(t);
  hub.cards = [card(20, "Ready")];
  hub.openIssues = [
    by(20, "Mortenjenne"),
    by(26, "Mortenjenne"),
    by(44, "Mortenjenne"),
    by(61, "app/github-actions"),
    by(70, "a-stranger"),
  ];
  // Also when the ticket itself can't start.
  hub.redNight = true;
  assert.throws(() => workon("26", tools), /Fix 99 first/);
  assert.deepEqual(moved, ["26 Backlog", "44 Backlog", "61 Backlog"]);
});

test("the ticket about a red night can start", (t) => {
  const { tools, hub, moved } = madeUpProject(t);
  hub.redNight = true;
  hub.issue.labels = [{ name: "red-night" }];
  workon("99", tools);
  assert.deepEqual(moved, ["99 In progress"]);
});

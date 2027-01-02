import assert from "node:assert/strict";
import { test } from "node:test";
import { deliver } from "./deliver.mjs";
import { builtTicket, text } from "./made-up-github.mjs";

const built = (t) => builtTicket(t, deliver);

test("a green pull request waits for the user, and nothing is merged", async (t) => {
  const { send, hub, reviewed, moved, git, said } = built(t);
  await send();
  assert.deepEqual([hub.merged, moved], [[], []]);
  assert.equal(hub.pulls[0].state, "open");
  assert.equal(hub.pulls[0].head.sha, reviewed);
  assert.equal(git("branch", "--show-current"), "ticket-26");
  assert.match(said.at(-1), /Ready for the user.*the pull/);
});

test("when the user has merged it, the same command moves the card and tidies up", async (t) => {
  const { send, userMerges, hub, reviewed, moved, git } = built(t);
  await send();
  userMerges();
  await send({ reviewed: undefined, text: undefined });
  assert.deepEqual(hub.merged, [reviewed]);
  assert.equal(hub.pulls[0].title, "See my seat");
  assert.equal(hub.pulls[0].body, `Part of #26\n\n${text}`);
  assert.deepEqual(moved, ["26 Measure"]);
  assert.equal(git("branch", "--show-current"), "main");
  assert.equal(git("branch", "--list", "ticket-26"), "");
});

test("one branch can hold two tickets, when they and the title are written", async (t) => {
  const { send, userMerges, hub, moved, git } = built(t);
  git("branch", "-m", "fix/both");
  await assert.rejects(send(), /Which ticket/);
  await assert.rejects(send({ tickets: ["61", "63"] }), /needs --title/);
  await send({ tickets: ["61", "63"], title: "Both" });
  assert.match(hub.pulls[0].body, /^Part of #61\n\nPart of #63\n\n/);
  userMerges();
  await send({ tickets: ["61", "63"] });
  assert.deepEqual(moved, ["61 Measure", "63 Measure"]);
});

test("a red gate stops it, and it goes on with the same pull request afterwards", async (t) => {
  const { send, hub, said } = built(t);
  hub.gate = "failure";
  await assert.rejects(send(), /The gate is red/);
  assert.doesNotMatch(said.join("\n"), /Ready/);
  hub.gate = "success";
  await send();
  assert.equal(hub.pulls.length, 1);
  assert.match(said.at(-1), /Ready/);
});

test("only GitHub's own machines can say that the gate is green", async (t) => {
  const { send, hub, said } = built(t);
  hub.gateFrom = 1;
  await assert.rejects(send(), /didn't answer in time/);
  assert.doesNotMatch(said.join("\n"), /Ready/);
});

test("when main moves while it waits, the gate runs again on both together", async (t) => {
  const { send, hub, reviewed, moveMain, git } = built(t);
  let looks = 0;
  hub.whileWaiting = () => ++looks === 1 && moveMain("other");
  await send();
  assert.equal(looks, 2);
  const { sha } = hub.pulls[0].head;
  assert.notEqual(sha, reviewed);
  assert.equal(git("show", `${sha}:other`), "other");
});

test("a night that turns red while it waits stops it", async (t) => {
  const { send, hub, said } = built(t);
  hub.whileWaiting = () => (hub.redNight = true);
  await assert.rejects(send(), /Fix 99 first/);
  assert.doesNotMatch(said.join("\n"), /Ready/);
  hub.pulls[0].labels = [{ name: "fixes-red-night" }];
  await send();
  assert.match(said.at(-1), /Ready/);
});

test("stopped right after the merge, it only does what is left", async (t) => {
  const { send, userMerges, hub, moved, tools, git } = built(t);
  await send();
  userMerges();
  const { move } = tools;
  tools.move = () => {
    throw new Error("no connection");
  };
  await assert.rejects(send(), /no connection/);
  tools.move = move;
  await send({ reviewed: undefined, text: undefined });
  assert.equal(hub.merged.length, 1);
  assert.deepEqual(moved, ["26 Measure"]);
  assert.equal(git("branch", "--show-current"), "main");
});

test("the fix for a red night gets through, and says what it is", async (t) => {
  const { send, hub, said } = built(t);
  hub.redNight = true;
  await assert.rejects(send(), /Fix 99 first/);
  hub.issue.labels = [{ name: "red-night" }];
  await send();
  assert.deepEqual(hub.pulls[0].labels, [{ name: "fixes-red-night" }]);
  assert.match(said.at(-1), /Ready/);
});

test("a better text replaces the old one", async (t) => {
  const { send, hub } = built(t);
  hub.gate = "failure";
  await assert.rejects(send(), /The gate is red/);
  hub.gate = "success";
  await send({ title: "Find my seat", text: "Better words." });
  assert.equal(hub.pulls.length, 1);
  assert.equal(hub.pulls[0].body, "Part of #26\n\nBetter words.");
  assert.equal(hub.pulls[0].title, "Find my seat");
});

test("when the gate has run twice for a commit, the newest answer counts", async (t) => {
  const { send, hub, said } = built(t);
  hub.gate = ["success", "failure"];
  await assert.rejects(send(), /The gate is red/);
  hub.gate = ["failure", "success"];
  await send();
  assert.match(said.at(-1), /Ready/);
});

test("work that was added while it waited isn't called ready", async (t) => {
  const { send, hub, git, commit, reviewed } = built(t);
  let later;
  hub.whileWaiting = () => (later ??= commit("later"));
  await assert.rejects(send(), /Check it, and give the newest commit/);
  assert.equal(git("rev-parse", "origin/ticket-26"), reviewed);
  await send({ reviewed: later });
  assert.equal(hub.pulls[0].head.sha, later);
});

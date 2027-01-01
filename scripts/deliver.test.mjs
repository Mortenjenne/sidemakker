import assert from "node:assert/strict";
import { test } from "node:test";
import { deliver } from "./deliver.mjs";
import { builtTicket, text } from "./made-up-github.mjs";

const built = (t) => builtTicket(t, deliver);

test("the commit that passed the gate is merged, and the card waits to be tried", async (t) => {
  const { send, hub, reviewed, moved, git } = built(t);
  await send();
  assert.deepEqual(hub.merged, [reviewed]);
  assert.equal(hub.pulls[0].title, "See my seat");
  assert.equal(hub.pulls[0].body, `Part of #26\n\n${text}`);
  assert.deepEqual(moved, ["26 Measure"]);
  assert.equal(git("branch", "--show-current"), "main");
  assert.equal(git("branch", "--list", "ticket-26"), "");
});

test("one branch can hold two tickets, when they and the title are written", async (t) => {
  const { send, hub, moved, git } = built(t);
  git("branch", "-m", "fix/both");
  await assert.rejects(send(), /Which ticket/);
  await assert.rejects(send({ tickets: ["61", "63"] }), /needs --title/);
  await send({ tickets: ["61", "63"], title: "Both" });
  assert.match(hub.pulls[0].body, /^Part of #61\n\nPart of #63\n\n/);
  assert.deepEqual(moved, ["61 Measure", "63 Measure"]);
});

test("a red gate stops it, and it goes on with the same pull request afterwards", async (t) => {
  const { send, hub, moved } = built(t);
  hub.gate = "failure";
  await assert.rejects(send(), /The gate is red/);
  assert.deepEqual([hub.merged, moved], [[], []]);
  hub.gate = "success";
  await send();
  assert.equal(hub.pulls.length, 1);
  assert.equal(hub.merged.length, 1);
});

test("only GitHub's own machines can say that the gate is green", async (t) => {
  const { send, hub } = built(t);
  hub.gateFrom = 1;
  await assert.rejects(send(), /didn't answer in time/);
  assert.deepEqual(hub.merged, []);
});

test("when main moves while it waits, the gate runs again on both together", async (t) => {
  const { send, hub, reviewed, moveMain, git } = built(t);
  let looks = 0;
  hub.whileWaiting = () => ++looks === 1 && moveMain("other");
  await send();
  assert.equal(looks, 2);
  assert.notEqual(hub.merged[0], reviewed);
  assert.equal(git("show", `${hub.merged[0]}:other`), "other");
});

test("a night that turns red while it waits stops the merge", async (t) => {
  const { send, hub } = built(t);
  hub.whileWaiting = () => (hub.redNight = true);
  await assert.rejects(send(), /Fix 99 first/);
  assert.deepEqual(hub.merged, []);
  hub.pulls[0].labels = [{ name: "fixes-red-night" }];
  await send();
  assert.equal(hub.merged.length, 1);
});

test("stopped right after the merge, it only does what is left", async (t) => {
  const { send, hub, moved, tools, git } = built(t);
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

test("a pull request from a stranger's copy with the same branch name is never touched", async (t) => {
  const { send, hub, reviewed } = built(t);
  hub.fromOthers = [{ number: 666, state: "OPEN", isCrossRepository: true, labels: [] }];
  await send();
  assert.equal(hub.pulls[0].state, "MERGED");
  assert.deepEqual(hub.merged, [reviewed]);
});

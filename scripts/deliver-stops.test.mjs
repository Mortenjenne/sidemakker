import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { deliver } from "./deliver.mjs";
import { builtTicket } from "./made-up-github.mjs";

const built = (t) => builtTicket(t, deliver);

test("nothing that came after the review gets through, except main itself", async (t) => {
  const { send, hub, commit, moveMain, git } = built(t);
  await assert.rejects(send({ reviewed: undefined }), /Add --reviewed/);
  await assert.rejects(send({ reviewed: "HEAD" }), /Add --reviewed/);
  const before = git("rev-parse", "HEAD");
  commit("sneaky");
  await assert.rejects(send(), /Check it, and give the newest commit/);

  // Hidden in the merge with main.
  git("reset", "--quiet", "--hard", before);
  moveMain("other");
  git("fetch", "--quiet");
  git("merge", "--quiet", "--no-commit", "--no-ff", "origin/main");
  commit("sneaky");
  await assert.rejects(send(), /Check it, and give the newest commit/);

  // Another branch than main.
  git("reset", "--quiet", "--hard", before);
  git("switch", "--quiet", "--create", "elsewhere", "origin/main");
  commit("sneaky");
  git("switch", "--quiet", "ticket-26");
  git("merge", "--quiet", "--no-edit", "elsewhere");
  await assert.rejects(send(), /Check it, and give the newest commit/);
  assert.deepEqual([hub.pulls, hub.merged], [[], []]);
});

test("when main changed the same lines, a person has to look", async (t) => {
  const { send, hub, moveMain, git, reviewed } = built(t);
  moveMain("seat", "another seat");
  await assert.rejects(send(), /changed the same lines/);
  assert.equal(git("rev-parse", "HEAD"), reviewed);
  assert.equal(git("status", "--porcelain"), "");
  assert.deepEqual(hub.pulls, []);
});

test("a text that closes the ticket or tells something private is refused, and so is no text", async (t) => {
  const { send, hub } = built(t);
  for (const word of ["Closes #26", "fixed: #26", "Resolves Mortenjenne/sidemakker#26"])
    await assert.rejects(send({ text: word }), /Write "Part of"/, word);
  await assert.rejects(send({ title: "Fix #26" }), /Write "Part of"/);
  await assert.rejects(send({ text: " " }), /Write the text/);
  for (const secret of ["Til Hemmelig Skole", `ssh ${[203, 0, 113, 7].join(".")}`])
    await assert.rejects(send({ text: secret }), ({ message }) => {
      assert.match(message, /Everyone can read it/);
      assert.doesNotMatch(message, /hemmelig|203/i);
      return true;
    });
  assert.deepEqual(hub.pulls, []);
});

test("it stops on main, with unsaved work, and for a pull request that isn't ready", async (t) => {
  const { send, hub, git } = built(t);
  hub.gate = "failure";
  await assert.rejects(send(), /The gate is red/);
  hub.gate = "success";
  for (const change of [{ draft: true }, { base: { ref: "other" } }]) {
    const normal = { ...hub.pulls[0] };
    Object.assign(hub.pulls[0], change);
    await assert.rejects(send(), /draft|isn't for main/);
    Object.assign(hub.pulls[0], normal);
  }
  writeFileSync(join(git("rev-parse", "--show-toplevel"), "unsaved"), "");
  await assert.rejects(send(), /unsaved work/);
  git("clean", "--quiet", "--force");
  git("switch", "--quiet", "main");
  await assert.rejects(send(), /Go to the ticket's branch/);
  assert.deepEqual(hub.merged, []);
});

test("a private email address on main is told, without showing it", async (t) => {
  const { send, userMerges, hub } = built(t);
  await send();
  hub.email = "someone@example.com";
  userMerges();
  await assert.rejects(send(), (error) => {
    assert.match(error.message, /private email address/);
    assert.doesNotMatch(error.message, /example/);
    return true;
  });
});

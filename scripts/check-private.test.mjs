import assert from "node:assert/strict";
import { test } from "node:test";
import { findPrivate, parseWords } from "./check-private.mjs";

// Joined from pieces, so this file does not trip the check itself.
const join = (...parts) => parts.join("");

test("ordinary text is fine", () => {
  assert.deepEqual(findPrivate("Alma sits next to Noah.", ["hillside"]), []);
});

test("finds a private word in any case and names the line, not the word", () => {
  const found = findPrivate("First line\nWelcome to HillSide School", ["hillside"]);
  assert.deepEqual(found, [{ line: 2, what: "a private word" }]);
});

for (const [what, text] of [
  ["a private key", join("-----BEGIN OPENSSH ", "PRIVATE KEY-----")],
  ["a GitHub token", join("gh", "p_", "a1B2".repeat(9))],
  ["a GitHub token", join("github", "_pat_", "a1B2".repeat(9))],
  ["a password in a web address", join("postgres://teacher:", "hunter2", "@db:5432/app")],
  ["a server's IP address", join("ssh 203.0", ".113.7")],
]) {
  test(`finds ${what}: ${text.slice(0, 8)}…`, () => {
    assert.deepEqual(findPrivate(text, []), [{ line: 1, what }]);
  });
}

test("allows placeholders and local addresses", () => {
  const text = "postgres://${USER}:${PASSWORD}@db/app\n127.0.0.1\n0.0.0.0";
  assert.deepEqual(findPrivate(text, []), []);
});

test("reads one word per line and skips blanks and comments", () => {
  assert.deepEqual(parseWords("# names\nHillside\r\n\n  Oak Street \n"), [
    "hillside",
    "oak street",
  ]);
});

import assert from "node:assert/strict";
import { test } from "node:test";
import { releaseNotes } from "./release.mjs";

const changelog = `# Changelog

## 0.2.0 - 2027-02-01

- Log in as the teacher.

## 0.1.0 - 2027-01-15

- Seat a class with one press.
- Open the plan with a code.
`;

test("finds the notes for the newest version and stops at the next", () => {
  assert.equal(releaseNotes(changelog, "0.2.0"), "- Log in as the teacher.");
});

test("0.0.0 means that nothing has been released yet", () => {
  assert.equal(releaseNotes("# Changelog\n", "0.0.0"), null);
});

test("a version without notes is refused", () => {
  assert.throws(() => releaseNotes(changelog, "0.3.0"), /no notes for 0\.3\.0/);
  assert.throws(
    () => releaseNotes("## 0.3.0 - 2027-03-01\n\n## 0.2.0\n\n- Old", "0.3.0"),
    /no notes/,
  );
});

test("one version is not mistaken for another", () => {
  assert.throws(() => releaseNotes("## 0.1.10 - 2027-01-15\n\n- Ten", "0.1.1"), /no notes/);
  assert.throws(() => releaseNotes("## 0.1.10 - 2027-01-15\n\n- Ten", "0x1.10"), /not a version/);
});

test("only major.minor.patch counts as a version", () => {
  for (const wrong of ["1.0", "v1.0.0", "1.0.0-beta", "", undefined]) {
    assert.throws(() => releaseNotes(changelog, wrong), /not a version/);
  }
});

test("a forgotten version number is refused", () => {
  assert.throws(() => releaseNotes(changelog, "0.1.0"), /newest notes are for 0\.2\.0/);
  assert.throws(() => releaseNotes(changelog, "0.0.0"), /newest notes are for 0\.2\.0/);
});

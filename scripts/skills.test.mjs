// Claude reads .claude/skills and Codex reads .agents/skills. Both must know the same.
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";

const CLAUDE = ".claude/skills";
const CODEX = ".agents/skills";

/** Made for each agent by its own installer, so the two are not alike. */
const MADE_FOR_EACH = "impeccable";
/** Older ones that do the same as Matt Pocock's. Codex never had them. */
const ONLY_CLAUDE = [
  "code-review-and-quality",
  "debugging-and-error-recovery",
  "incremental-implementation",
  "test-driven-development",
];

const skillsIn = (folder) => readdirSync(folder).filter((name) => name !== MADE_FOR_EACH);

function filesIn(folder) {
  return readdirSync(folder, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name).slice(folder.length + 1))
    .toSorted();
}

// Git may write other line endings on Windows.
const textOf = (...path) => readFileSync(join(...path), "utf8").replaceAll("\r\n", "\n");

test("both agents have the same skills", () => {
  for (const folder of [CLAUDE, CODEX]) assert.ok(readdirSync(folder).includes(MADE_FOR_EACH));
  for (const name of ONLY_CLAUDE) assert.ok(skillsIn(CLAUDE).includes(name), `${name} is gone`);
  const claude = skillsIn(CLAUDE).filter((name) => !ONLY_CLAUDE.includes(name));
  assert.deepEqual(skillsIn(CODEX), claude);
});

for (const skill of skillsIn(CODEX))
  test(`${skill} is the same for both agents`, () => {
    const [claude, codex] = [join(CLAUDE, skill), join(CODEX, skill)];
    assert.deepEqual(filesIn(codex), filesIn(claude));
    for (const file of filesIn(claude))
      assert.equal(textOf(codex, file), textOf(claude, file), `${file} differs`);
  });

test("Claude gets the guide that Codex reads", () => {
  assert.equal(textOf("CLAUDE.md").trim(), "@AGENTS.md");
});

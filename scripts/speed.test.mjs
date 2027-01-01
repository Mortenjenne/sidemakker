import assert from "node:assert/strict";
import { test } from "node:test";
import { judge, lookAfterIssue, readNumbers } from "./speed.mjs";

const round = (most) => ({ half: 20, most, errors: 0, bytes: 900 });
const measured = (changes = {}) => ({
  "Start page": [round(90), round(100), round(110)],
  "Health check, asks the database": [round(50), round(50), round(50)],
  "Login page": [round(80), round(80), round(80)],
  "Student page": [round(150), round(160), round(200)],
  ...changes,
});
const slow = { "Student page": [round(150), round(201), round(150)] };

test("200 ms in every round is fast enough", () => {
  assert.deepEqual(judge([measured(), measured()], 200).slow, []);
});

test("a page is too slow when it misses the goal in both measurements", () => {
  assert.deepEqual(judge([measured(slow), measured(slow)], 200).slow, ["Student page"]);
});

test("one slow measurement is not enough, and neither are two different pages", () => {
  assert.deepEqual(judge([measured(slow), measured()], 200).slow, []);
  const other = { "Login page": [round(900), round(900), round(900)] };
  assert.deepEqual(judge([measured(slow), measured(other)], 200).slow, []);
});

test("the table shows each round next to the goal", () => {
  const { text } = judge([measured(slow), measured(slow)], 200);
  assert.match(
    text,
    /\| Student page \| 150, \*\*201\*\*, 150 ms \| 150, \*\*201\*\*, 150 ms \| 200 ms \| Too slow \|/,
  );
  assert.match(text, /\| Start page \| 90, 100, 110 ms \| 90, 100, 110 ms \| 200 ms \| Yes \|/);
  assert.match(judge([measured(slow), measured()], 200).text, /\| Only missed once \|/);
});

test("numbers that are missing, wrong or odd are a failure, never fast enough", () => {
  assert.deepEqual(readNumbers(JSON.stringify(measured())), measured());
  const { "Student page": _, ...withoutPlan } = measured();
  const bad = [
    "",
    "not json",
    "null",
    "{}",
    JSON.stringify(withoutPlan),
    JSON.stringify(measured({ "Login page": [] })),
    JSON.stringify(measured({ "Login page": [round("::error::x")] })),
    JSON.stringify(measured({ "Login page": [{ ...round(10), errors: 1 }] })),
    JSON.stringify({ ...measured(), "[a link](https://example.com)": [round(1)] }),
  ];
  for (const text of bad) assert.throws(() => readNumbers(text), /measurement/, text);
});

/** Stands in for GitHub: remembers what was asked, and has the issue that is open. */
function github(open) {
  const asked = [];
  const gh = (...args) => {
    if (args[1] === "list") return open ? `${open}\n` : "\n";
    asked.push(args.slice(0, args[1] === "create" ? 2 : 3).join(" "));
    return "";
  };
  return { asked, gh };
}
const tooSlow = { slow: ["Student page"], isMet: false, text: "the numbers" };
const fine = { slow: [], isMet: true, text: "the numbers" };

test("too slow opens one issue, and adds to it while it is open", () => {
  const first = github(null);
  lookAfterIssue(tooSlow, "https://example.com/run", first.gh);
  assert.deepEqual(first.asked, ["issue create"]);
  const again = github(7);
  lookAfterIssue(tooSlow, "https://example.com/run", again.gh);
  assert.deepEqual(again.asked, ["issue comment 7"]);
});

test("a goal that was missed once neither opens an issue nor closes it", () => {
  const once = judge([measured(slow), measured()], 200);
  for (const open of [7, null]) {
    const { asked, gh } = github(open);
    lookAfterIssue(once, "https://example.com/run", gh);
    assert.deepEqual(asked, []);
  }
});

test("fast enough closes the issue, and does nothing when there is none", () => {
  const open = github(7);
  lookAfterIssue(fine, "https://example.com/run", open.gh);
  assert.deepEqual(open.asked, ["issue close 7"]);
  const none = github(null);
  lookAfterIssue(fine, "https://example.com/run", none.gh);
  assert.deepEqual(none.asked, []);
});

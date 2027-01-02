import { expect, test } from "vitest";
import { readPlan } from "./read-plan";

const id = "11111111-1111-4111-8111-111111111111";
const plan = {
  classId: 1,
  seats: [id, null],
  locked: [id],
  randomized: null,
  turn: { page: id, number: 1 },
};

const request = (body: string, type = "application/json") =>
  new Request("http://localhost/teacher/api/save-plan", {
    method: "POST",
    body,
    headers: { "Content-Type": type, "Content-Length": String(body.length) },
  });

test("reads a plan", async () => {
  expect(await readPlan(request(JSON.stringify(plan)))).toEqual(plan);
  const byChance = { ...plan, randomized: [null, id] };
  expect(await readPlan(request(JSON.stringify(byChance)))).toEqual(byChance);
});

test("a page from before there were locks can still save its plan", async () => {
  const { locked: _, ...old } = plan;
  expect(await readPlan(request(JSON.stringify(old)))).toEqual({ ...plan, locked: [] });
});

test("reads the largest plan there can be, also right after it was randomized", async () => {
  const seats = Array(200).fill(id);
  const largest = { ...plan, seats, locked: Array(100).fill(id), randomized: seats };
  expect(await readPlan(request(JSON.stringify(largest)))).toEqual(largest);
});

test("says no to anything else, however odd it is", async () => {
  const odd = [
    null,
    [],
    { ...plan, classId: "1" },
    { ...plan, classId: 0 },
    { ...plan, seats: ["Alma"] },
    { ...plan, seats: Array(201).fill(null) },
    { ...plan, locked: [null] },
    { ...plan, locked: ["Alma"] },
    { ...plan, locked: Array(101).fill(id) },
    { ...plan, randomized: undefined },
    { ...plan, randomized: ["Alma"] },
    { ...plan, turn: undefined },
    { ...plan, turn: { page: id, number: 1.5 } },
  ];
  for (const input of odd) {
    expect(await readPlan(request(JSON.stringify(input))), JSON.stringify(input)).toBe(null);
  }
  expect(await readPlan(request("{"))).toBe(null);
});

test("says no to a form from another website, and to something far too large", async () => {
  expect(await readPlan(request(JSON.stringify(plan), "text/plain"))).toBe(null);
  const huge = JSON.stringify({ ...plan, more: "x".repeat(20_000) });
  expect(await readPlan(request(huge))).toBe(null);
  const unknownSize = request(JSON.stringify(plan));
  unknownSize.headers.delete("content-length");
  expect(await readPlan(unknownSize)).toBe(null);
});

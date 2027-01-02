import { beforeEach, expect, test, vi } from "vitest";
import { POST as add } from "./add-rule/route";
import { POST as remove } from "./remove-rule/route";

const { addRule, removeRule, teacherFrom } = vi.hoisted(() => ({
  teacherFrom: vi.fn(async (): Promise<number | null> => 7),
  addRule: vi.fn(async (..._asked: unknown[]): Promise<unknown> => true),
  removeRule: vi.fn(async (..._asked: unknown[]): Promise<unknown> => true),
}));
vi.mock("../../../server/database", () => ({
  database: () => null,
  inTime: <T>(asked: Promise<T>) => asked,
}));
vi.mock("../../../server/teacher", () => ({ teacherFrom }));
vi.mock("../../../server/rules", () => ({ addRule, removeRule }));

const one = "11111111-1111-4111-8111-111111111111";
const other = "22222222-2222-4222-8222-222222222222";
const rule = { classId: 1, kind: "apart", pair: [one, other] };
const both = [
  [add, addRule],
  [remove, removeRule],
] as const;

function ask(input: unknown, type = "application/json") {
  const body = JSON.stringify(input);
  const headers = { "Content-Type": type, "Content-Length": String(Buffer.byteLength(body)) };
  return new Request("http://localhost/teacher", { method: "POST", body, headers });
}

beforeEach(() => void vi.clearAllMocks());

test("rules are added and removed for the teacher who is logged in, and for nobody else", async () => {
  for (const [send, work] of both) {
    expect((await send(ask({ ...rule, teacherId: 1 }))).status).toBe(200);
    expect(work.mock.calls).toEqual([[null, 7, rule]]);
    teacherFrom.mockResolvedValueOnce(null);
    expect((await send(ask(rule))).status).toBe(401);
    expect((await send(ask(rule, "text/plain"))).status).toBe(400);
    expect(work).toHaveBeenCalledTimes(1);
  }
});

test("why a rule is refused is an answer, and a class that isn't there is a no", async () => {
  addRule.mockResolvedValueOnce("partner").mockResolvedValueOnce(null);
  const answer = await add(ask(rule));
  expect([answer.status, await answer.json()]).toEqual([200, "partner"]);
  expect((await add(ask(rule))).status).toBe(409);
});

test("nothing is done with what makes no sense", async () => {
  const odd = [
    null,
    { ...rule, classId: "1" },
    { ...rule, kind: "beside" },
    { ...rule, kind: undefined },
    { ...rule, pair: [one] },
    { ...rule, pair: [one, other, one] },
    { ...rule, pair: [one, "Bo"] },
    { ...rule, pair: [one, null] },
  ];
  for (const [send, work] of both) {
    for (const input of odd) {
      expect((await send(ask(input))).status, JSON.stringify(input)).toBe(400);
    }
    expect(work).not.toHaveBeenCalled();
  }
});

test("who the rule is about never ends up in the log when it fails", async () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  for (const [send, work] of both) {
    work.mockRejectedValueOnce(new Error(`Key (one, other)=(${one}, ${other}) already exists`));
    expect((await send(ask(rule))).status).toBe(503);
  }
  expect(log).toHaveBeenCalledTimes(2);
  expect(JSON.stringify(log.mock.calls)).not.toContain(one);
});

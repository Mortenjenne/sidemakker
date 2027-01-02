import { beforeEach, expect, test, vi } from "vitest";
import { POST as save } from "./save-plan/route";
import { POST as publishPlan } from "./publish-plan/route";
import { POST as changeCode } from "./replace-code/route";

const { saveDraft, tablesHaveChanged, publish, replaceCode, teacherFrom } = vi.hoisted(() => ({
  teacherFrom: vi.fn(async (): Promise<number | null> => 7),
  saveDraft: vi.fn(async (..._asked: unknown[]) => true),
  tablesHaveChanged: vi.fn(async (..._asked: unknown[]) => false),
  publish: vi.fn(async (..._asked: unknown[]): Promise<string | null> => "ABCD2345"),
  replaceCode: vi.fn(async (..._asked: unknown[]): Promise<string | null> => "EFGH6789"),
}));
vi.mock("../../../server/database", () => ({
  database: () => null,
  inTime: <T>(asked: Promise<T>) => asked,
}));
vi.mock("../../../server/teacher", () => ({ teacherFrom }));
vi.mock("../../../server/planner", () => ({ saveDraft, tablesHaveChanged }));
vi.mock("../../../server/publish", () => ({ publish, replaceCode }));

const page = "11111111-1111-4111-8111-111111111111";
const plan = {
  classId: 1,
  seats: [null, null],
  locked: [],
  randomized: null,
  turn: { page, number: 1 },
};

function ask(input: unknown) {
  const body = JSON.stringify(input);
  const headers = new Headers({
    "Content-Type": "application/json",
    "Content-Length": String(body.length),
  });
  return new Request("http://localhost/teacher", { method: "POST", body, headers });
}

beforeEach(() => void vi.clearAllMocks());

test("nothing is saved or published for someone who isn't logged in", async () => {
  teacherFrom.mockResolvedValueOnce(null).mockResolvedValueOnce(null);
  expect((await save(ask(plan))).status).toBe(401);
  expect((await publishPlan(ask(plan))).status).toBe(401);
  expect(saveDraft).not.toHaveBeenCalled();
  expect(publish).not.toHaveBeenCalled();
});

test("for the teacher they do as they are told, but only with a plan that makes sense", async () => {
  expect(await (await save(ask(plan))).json()).toBe(true);
  expect(await (await publishPlan(ask(plan))).json()).toBe("ABCD2345");
  expect((await save(ask({ ...plan, seats: ["Alma"] }))).status).toBe(400);
  expect((await publishPlan(ask(null))).status).toBe(400);
  // And only for the teacher who is logged in, whatever the plan says.
  expect(saveDraft.mock.calls).toEqual([[null, 7, plan]]);
  expect(publish.mock.calls).toEqual([[null, 7, plan]]);
});

test("a refused plan is a no, and an error means that nobody knows", async () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  publish.mockResolvedValueOnce(null);
  expect((await publishPlan(ask(plan))).status).toBe(409);
  publish.mockRejectedValueOnce(new Error("Alma is in the way"));
  expect((await publishPlan(ask(plan))).status).toBe(503);
  expect(JSON.stringify(log.mock.calls)).not.toContain("Alma");
});

test("a stale room is distinguished from other refusals, including when publishing", async () => {
  const older = { ...plan, tableVersion: 1 };
  tablesHaveChanged.mockResolvedValueOnce(true).mockResolvedValueOnce(true);
  saveDraft.mockResolvedValueOnce(false);
  publish.mockResolvedValueOnce(null);
  expect(await (await save(ask(older))).json()).toBe("room changed");
  expect(await (await publishPlan(ask(older))).json()).toBe("room changed");
  expect(tablesHaveChanged.mock.calls).toEqual([
    [null, 7, older],
    [null, 7, older],
  ]);
  saveDraft.mockResolvedValueOnce(false);
  expect((await save(ask(older))).status).toBe(409);
});

test("a code is replaced for the teacher who is logged in, and nobody else", async () => {
  const question = { classId: 1, code: "ABCD2345" };
  expect(await (await changeCode(ask({ ...question, teacherId: 1 }))).json()).toBe("EFGH6789");
  expect(replaceCode.mock.calls).toEqual([[null, 7, question]]);
  teacherFrom.mockResolvedValueOnce(null);
  expect((await changeCode(ask(question))).status).toBe(401);
  for (const code of ["", "abcd2345", "ABCD234", "ABCD2340", 12345678, null, undefined]) {
    expect((await changeCode(ask({ ...question, code }))).status, String(code)).toBe(400);
  }
  expect((await changeCode(ask({ ...question, classId: "1" }))).status).toBe(400);
  expect(replaceCode).toHaveBeenCalledTimes(1);
  replaceCode.mockResolvedValueOnce(null);
  expect((await changeCode(ask(question))).status).toBe(409);
});

test("the code never ends up in the log when it couldn't be replaced", async () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  replaceCode.mockRejectedValueOnce(new Error("Key (code)=(ABCD2345) already exists"));
  expect((await changeCode(ask({ classId: 1, code: "ABCD2345" }))).status).toBe(503);
  expect(JSON.stringify(log.mock.calls)).not.toContain("ABCD2345");
});

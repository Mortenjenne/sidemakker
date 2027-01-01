import { beforeEach, expect, test, vi } from "vitest";
import { POST as save } from "./save-plan/route";
import { POST as publishPlan } from "./publish-plan/route";

const { saveDraft, publish, teacherFrom } = vi.hoisted(() => ({
  teacherFrom: vi.fn(async (): Promise<number | null> => 7),
  saveDraft: vi.fn(async (..._asked: unknown[]) => true),
  publish: vi.fn(async (..._asked: unknown[]): Promise<string | null> => "ABCD2345"),
}));
vi.mock("../../../server/database", () => ({
  database: () => null,
  inTime: <T>(asked: Promise<T>) => asked,
}));
vi.mock("../../../server/teacher", () => ({ teacherFrom }));
vi.mock("../../../server/planner", () => ({ saveDraft }));
vi.mock("../../../server/publish", () => ({ publish }));

const page = "11111111-1111-4111-8111-111111111111";
const plan = { classId: 1, seats: [null, null], turn: { page, number: 1 } };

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

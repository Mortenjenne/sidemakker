import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { POST as save } from "./gem/route";
import { POST as publishPlan } from "./udgiv/route";

const { saveDraft, publish } = vi.hoisted(() => ({
  saveDraft: vi.fn(async () => true),
  publish: vi.fn(async (): Promise<string | null> => "ABCD2345"),
}));
vi.mock("../../server/database", () => ({
  database: () => null,
  inTime: <T>(asked: Promise<T>) => asked,
}));
vi.mock("../../server/planner", () => ({ saveDraft }));
vi.mock("../../server/publish", () => ({ publish }));

const PASSWORD = "den rigtige og lange";
const page = "11111111-1111-4111-8111-111111111111";
const plan = { classId: 1, seats: [null, null], turn: { page, number: 1 } };

function ask(input: unknown, password?: string) {
  const body = JSON.stringify(input);
  const headers = new Headers({
    "Content-Type": "application/json",
    "Content-Length": String(body.length),
  });
  if (password) {
    headers.set("Authorization", `Basic ${Buffer.from(`x:${password}`).toString("base64")}`);
  }
  return new Request("http://localhost/laerer", { method: "POST", body, headers });
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv("TEACHER_PASSWORD", PASSWORD);
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

test("saving and publishing check the password themselves, even if the door was forgotten", async () => {
  for (const password of [undefined, "forkert"]) {
    expect((await save(ask(plan, password))).status).toBe(401);
    expect((await publishPlan(ask(plan, password))).status).toBe(401);
  }
  expect(saveDraft).not.toHaveBeenCalled();
  expect(publish).not.toHaveBeenCalled();
});

test("with the password they do as they are told, but only with a plan that makes sense", async () => {
  expect(await (await save(ask(plan, PASSWORD))).json()).toBe(true);
  expect(await (await publishPlan(ask(plan, PASSWORD))).json()).toBe("ABCD2345");
  expect((await save(ask({ ...plan, seats: ["Alma"] }, PASSWORD))).status).toBe(400);
  expect((await publishPlan(ask(null, PASSWORD))).status).toBe(400);
  expect(saveDraft).toHaveBeenCalledTimes(1);
  expect(publish).toHaveBeenCalledTimes(1);
});

test("a refused plan is a no, and an error means that nobody knows", async () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  publish.mockResolvedValueOnce(null);
  expect((await publishPlan(ask(plan, PASSWORD))).status).toBe(409);
  publish.mockRejectedValueOnce(new Error("Alma is in the way"));
  expect((await publishPlan(ask(plan, PASSWORD))).status).toBe(503);
  expect(JSON.stringify(log.mock.calls)).not.toContain("Alma");
});

import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { publishPlan } from "./publish-plan";
import { savePlan } from "./save-plan";

const { sent, saveDraft, publish } = vi.hoisted(() => ({
  sent: { headers: new Headers() },
  saveDraft: vi.fn(async () => true),
  publish: vi.fn(async () => "ABCD2345"),
}));
vi.mock("next/headers", () => ({ headers: async () => sent.headers }));
vi.mock("../../server/database", () => ({ database: () => null }));
vi.mock("../../server/planner", () => ({ saveDraft }));
vi.mock("../../server/publish", () => ({ publish }));

const plan = { classId: 1, seats: [null, null] };
const withPassword = (password: string) =>
  new Headers({ authorization: `Basic ${Buffer.from(`x:${password}`).toString("base64")}` });

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv("TEACHER_PASSWORD", "den rigtige");
});
afterEach(() => vi.unstubAllEnvs());

test("saving and publishing check the password themselves, whatever page they are asked from", async () => {
  for (const headers of [new Headers(), withPassword("forkert")]) {
    sent.headers = headers;
    expect(await savePlan(plan)).toBe(false);
    expect(await publishPlan(plan)).toBe(null);
  }
  expect(saveDraft).not.toHaveBeenCalled();
  expect(publish).not.toHaveBeenCalled();
});

test("with the password they do as they are told, but only with a plan that makes sense", async () => {
  sent.headers = withPassword("den rigtige");
  expect(await savePlan(plan)).toBe(true);
  expect(await publishPlan(plan)).toBe("ABCD2345");
  for (const odd of [null, "1", { classId: "1", seats: [] }, { classId: 1, seats: ["Alma"] }]) {
    expect(await savePlan(odd)).toBe(false);
    expect(await publishPlan(odd)).toBe(null);
  }
  expect(saveDraft).toHaveBeenCalledTimes(1);
  expect(publish).toHaveBeenCalledTimes(1);
});

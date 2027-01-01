import { beforeEach, expect, test, vi } from "vitest";
import { POST } from "./route";

const { createClass, teacherFrom } = vi.hoisted(() => ({
  teacherFrom: vi.fn(async (): Promise<number | null> => 7),
  createClass: vi.fn(async (..._asked: unknown[]): Promise<number | "taken"> => 12),
}));
vi.mock("../../../../server/database", () => ({
  database: () => null,
  inTime: <T>(asked: Promise<T>) => asked,
}));
vi.mock("../../../../server/teacher", () => ({ teacherFrom }));
vi.mock("../../../../server/classes", () => ({ createClass }));

const made = { name: "8. B", students: ["Alma", "Anne Sofie", "Emma K", "Emma S"] };

function send(input: unknown, type = "application/json") {
  const body = JSON.stringify(input);
  const headers = { "Content-Type": type, "Content-Length": String(Buffer.byteLength(body)) };
  return POST(
    new Request("http://localhost/teacher/api/create-class", { method: "POST", body, headers }),
  );
}

beforeEach(() => void vi.clearAllMocks());

test("the class is made for the teacher who is logged in, and for nobody else", async () => {
  expect(await (await send({ ...made, teacherId: 1 })).json()).toBe(12);
  expect(createClass.mock.calls).toEqual([[null, 7, made]]);
  teacherFrom.mockResolvedValueOnce(null);
  expect((await send(made)).status).toBe(401);
  expect(createClass).toHaveBeenCalledTimes(1);
});

test("a name that is taken is an answer, not a mistake", async () => {
  createClass.mockResolvedValueOnce("taken");
  const answer = await send(made);
  expect([answer.status, await answer.json()]).toEqual([200, "taken"]);
});

test.each([
  ["no name", { ...made, name: "" }],
  ["a name that can't be seen", { ...made, name: "\u200B" }],
  ["a name that is too long", { ...made, name: "8".repeat(41) }],
  ["no students", { ...made, students: [] }],
  ["far too many students", { ...made, students: Array.from({ length: 101 }, (_, i) => `E${i}`) }],
  ["two alike", { ...made, students: ["Emma", "emma"] }],
  ["one of two without a letter", { ...made, students: ["Emma", "Emma K"] }],
  ["a student who can't be stored", { ...made, students: ["Al\u200Bma"] }],
  ["a student with a long name", { ...made, students: ["A".repeat(41)] }],
  ["something else", null],
])("nothing is stored with %s", async (_, input) => {
  expect((await send(input)).status).toBe(400);
  expect(createClass).not.toHaveBeenCalled();
});

test("another website can't send a class with an ordinary form", async () => {
  expect((await send(made, "text/plain")).status).toBe(400);
  expect(createClass).not.toHaveBeenCalled();
});

test("the names never end up in the log when it fails", async () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  createClass.mockRejectedValueOnce(new Error("Alma is in the way"));
  expect((await send(made)).status).toBe(503);
  expect(log).toHaveBeenCalledOnce();
  expect(JSON.stringify(log.mock.calls)).not.toContain("Alma");
});

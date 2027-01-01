import { beforeEach, expect, test, vi } from "vitest";
import { POST } from "./route";

const { deleteClass, teacherFrom } = vi.hoisted(() => ({
  teacherFrom: vi.fn(async (): Promise<number | null> => 7),
  deleteClass: vi.fn(async (..._asked: unknown[]): Promise<true | "other name" | null> => true),
}));
vi.mock("../../../../server/database", () => ({
  database: () => null,
  inTime: <T>(asked: Promise<T>) => asked,
}));
vi.mock("../../../../server/teacher", () => ({ teacherFrom }));
vi.mock("../../../../server/classes", () => ({ deleteClass }));

const gone = { classId: 3, className: "8. B" };

function send(input: unknown, type = "application/json") {
  const body = JSON.stringify(input);
  const headers = { "Content-Type": type, "Content-Length": String(Buffer.byteLength(body)) };
  return POST(new Request("http://localhost/teacher", { method: "POST", body, headers }));
}

beforeEach(() => void vi.clearAllMocks());

test("the class is deleted for the teacher who is logged in, and for nobody else", async () => {
  expect(await (await send({ ...gone, teacherId: 1 })).json()).toBe(true);
  expect(deleteClass.mock.calls).toEqual([[null, 7, gone]]);
  teacherFrom.mockResolvedValueOnce(null);
  expect((await send(gone)).status).toBe(401);
  expect(deleteClass).toHaveBeenCalledTimes(1);
});

test("another name is an answer, and a class that isn't there is a no", async () => {
  deleteClass.mockResolvedValueOnce("other name").mockResolvedValueOnce(null);
  const answer = await send(gone);
  expect([answer.status, await answer.json()]).toEqual([200, "other name"]);
  expect((await send(gone)).status).toBe(409);
});

test("nothing is deleted without a name and a class, or by another website's form", async () => {
  const odd = [{ classId: 3 }, { ...gone, className: " " }, { ...gone, classId: "3" }, null];
  for (const input of odd) expect((await send(input)).status, JSON.stringify(input)).toBe(400);
  expect((await send(gone, "text/plain")).status).toBe(400);
  expect(deleteClass).not.toHaveBeenCalled();
});

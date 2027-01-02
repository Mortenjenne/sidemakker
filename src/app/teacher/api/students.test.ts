import { beforeEach, expect, test, vi } from "vitest";
import { POST as add } from "./add-student/route";
import { POST as remove } from "./remove-student/route";
import { POST as rename } from "./rename-student/route";
import { POST as restore } from "./restore-student/route";

const { addStudent, removeStudent, renameStudent, restoreStudent, teacherFrom } = vi.hoisted(
  () => ({
    teacherFrom: vi.fn(async (): Promise<number | null> => 7),
    addStudent: vi.fn(async (..._asked: unknown[]): Promise<unknown> => ({ id: "new" })),
    removeStudent: vi.fn(async (..._asked: unknown[]): Promise<unknown> => ({ place: 1 })),
    renameStudent: vi.fn(async (..._asked: unknown[]): Promise<unknown> => true),
    restoreStudent: vi.fn(async (..._asked: unknown[]): Promise<unknown> => true),
  }),
);
vi.mock("../../../server/database", () => ({
  database: () => null,
  inTime: <T>(asked: Promise<T>) => asked,
}));
vi.mock("../../../server/teacher", () => ({ teacherFrom }));
vi.mock("../../../server/students", () => ({
  addStudent,
  removeStudent,
  renameStudent,
  restoreStudent,
}));

const studentId = "11111111-1111-4111-8111-111111111111";
const mate = "22222222-2222-4222-8222-222222222222";
const added = { classId: 1, name: "Anne Sofie" };
const renamed = { ...added, studentId };
const gone = { classId: 1, studentId };
const back = {
  classId: 1,
  student: { id: studentId, name: "Bo" },
  place: 3,
  isLocked: true,
  apart: [mate],
  together: [],
};
const everyAddress = [
  [add, addStudent, added],
  [rename, renameStudent, renamed],
  [remove, removeStudent, gone],
  [restore, restoreStudent, back],
] as const;

function ask(input: unknown, type = "application/json") {
  const body = JSON.stringify(input);
  const headers = { "Content-Type": type, "Content-Length": String(Buffer.byteLength(body)) };
  return new Request("http://localhost/teacher", { method: "POST", body, headers });
}

beforeEach(() => void vi.clearAllMocks());

test("each does as it is told for the teacher who is logged in, and for nobody else", async () => {
  for (const [send, work, question] of everyAddress) {
    expect((await send(ask({ ...question, teacherId: 1 }))).status).toBe(200);
    expect(work.mock.calls).toEqual([[null, 7, question]]);
    teacherFrom.mockResolvedValueOnce(null);
    expect((await send(ask(question))).status).toBe(401);
    expect((await send(ask(question, "text/plain"))).status).toBe(400);
    expect(work).toHaveBeenCalledTimes(1);
  }
});

test("a name that is taken is an answer, and a class that isn't there is a no", async () => {
  addStudent.mockResolvedValueOnce("alike").mockResolvedValueOnce(null);
  const answer = await add(ask(added));
  expect([answer.status, await answer.json()]).toEqual([200, "alike"]);
  expect((await add(ask(added))).status).toBe(409);
});

test("nothing is done with what makes no sense", async () => {
  const names = ["", " Bo", "A".repeat(41), "Al\u200Bma", "Alma, Bo", null];
  const ids = ["Bo", "", null];
  const odd = [
    ...names.flatMap((name) => [
      [add, { ...added, name }] as const,
      [rename, { ...renamed, name }] as const,
      [restore, { ...back, student: { id: studentId, name } }] as const,
    ]),
    ...ids.flatMap((id) => [
      [rename, { ...renamed, studentId: id }] as const,
      [remove, { ...gone, studentId: id }] as const,
      [restore, { ...back, student: { id, name: "Bo" } }] as const,
      [restore, { ...back, apart: [id] }] as const,
    ]),
    [remove, { ...gone, classId: "1" }] as const,
    [restore, { ...back, place: 0 }] as const,
    [restore, { ...back, place: 1.5 }] as const,
    [restore, { ...back, isLocked: "yes" }] as const,
    [restore, { ...back, apart: Array(101).fill(mate) }] as const,
    [restore, { ...back, together: [mate, studentId] }] as const,
  ];
  for (const [send, input] of odd) {
    expect((await send(ask(input))).status, JSON.stringify(input)).toBe(400);
  }
  for (const [, work] of everyAddress) expect(work).not.toHaveBeenCalled();
});

test("the names never end up in the log when it fails", async () => {
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  for (const [send, work, question] of everyAddress) {
    work.mockRejectedValueOnce(new Error("Alma is in the way"));
    expect((await send(ask(question))).status).toBe(503);
  }
  expect(log).toHaveBeenCalledTimes(4);
  expect(JSON.stringify(log.mock.calls)).not.toContain("Alma");
});

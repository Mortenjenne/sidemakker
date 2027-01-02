import { beforeEach, expect, test, vi } from "vitest";
import { POST } from "./route";

const answer = { isMoved: true, tables: [{ x: 140, y: 118 }] };
const { moveTableInRoom, teacherFrom } = vi.hoisted(() => ({
  teacherFrom: vi.fn(async (): Promise<number | null> => 7),
  moveTableInRoom: vi.fn(async (..._asked: unknown[]): Promise<unknown> => null),
}));
vi.mock("../../../../server/database", () => ({
  database: () => null,
  inTime: <T>(asked: Promise<T>) => asked,
}));
vi.mock("../../../../server/teacher", () => ({ teacherFrom }));
vi.mock("../../../../server/room", () => ({ moveTableInRoom }));

const move = { classId: 1, table: 1, to: { x: 140, y: 118 } };

function ask(input: unknown) {
  const body = JSON.stringify(input);
  const headers = new Headers({
    "Content-Type": "application/json",
    "Content-Length": String(body.length),
  });
  return POST(new Request("http://localhost/teacher", { method: "POST", body, headers }));
}

beforeEach(() => void vi.clearAllMocks());

test("a table is moved for the teacher who is logged in, and nobody else", async () => {
  moveTableInRoom.mockResolvedValueOnce(answer);
  const moved = await ask({ ...move, teacherId: 1 });
  expect(moved.status).toBe(200);
  expect(await moved.json()).toEqual(answer);
  expect(moveTableInRoom.mock.calls).toEqual([[null, 7, move]]);
  // A class that isn't theirs.
  expect((await ask(move)).status).toBe(409);
  teacherFrom.mockResolvedValueOnce(null);
  expect((await ask(move)).status).toBe(401);
  expect(moveTableInRoom).toHaveBeenCalledTimes(2);
});

test("a table stands on a whole or half centimetre, and nowhere else", async () => {
  moveTableInRoom.mockResolvedValue(answer);
  expect((await ask({ ...move, to: { x: 52.5, y: 0 } })).status).toBe(200);
  const odd = [
    null,
    { ...move, classId: "1" },
    { ...move, table: 0 },
    { ...move, table: 1.5 },
    { ...move, to: undefined },
    { ...move, to: { x: 140 } },
    { ...move, to: { x: "140", y: 118 } },
    { ...move, to: { x: 140.123, y: 118 } },
    { ...move, to: { x: -1, y: 118 } },
    { ...move, to: { x: null, y: 118 } },
    { ...move, to: { x: 1e300, y: 118 } },
  ];
  moveTableInRoom.mockClear();
  for (const input of odd) expect((await ask(input)).status, JSON.stringify(input)).toBe(400);
  expect(moveTableInRoom).not.toHaveBeenCalled();
});

test("nothing but the spot is passed on", async () => {
  moveTableInRoom.mockResolvedValueOnce(answer);
  await ask({ ...move, to: { ...move.to, names: ["Alma"] } });
  expect(moveTableInRoom.mock.calls[0]?.[2]).toEqual(move);
});

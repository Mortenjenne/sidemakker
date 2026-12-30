import { expect, test } from "vitest";
import { isFree } from "./placing";
import { squareRoom } from "./square-room";

test("no table in the square room overlaps another or goes through a wall", () => {
  const tables = squareRoom.tables.map((spot) => ({ ...spot, angle: 0 }));
  tables.forEach((table, i) => {
    expect(isFree(table, tables.toSpliced(i, 1), squareRoom.room)).toBe(true);
  });
});

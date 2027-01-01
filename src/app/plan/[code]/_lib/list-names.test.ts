import { expect, test } from "vitest";
import { listNames } from "./list-names";

const room = { width: 800, depth: 800 };

test("everyone is listed in Danish order with their table and neighbour", () => {
  const plan = {
    room,
    tables: [
      { x: 100, y: 100, names: ["Åse", "Emma S"] as [string, string] },
      { x: 300, y: 100, names: ["Ægir", null] as [string, null] },
      { x: 500, y: 100, names: [null, null] as [null, null] },
      { x: 700, y: 100, names: ["Øyvind", "Emma K"] as [string, string] },
    ],
  };
  expect(listNames(plan)).toEqual([
    { name: "Emma K", table: 4, nextTo: "Øyvind" },
    { name: "Emma S", table: 1, nextTo: "Åse" },
    { name: "Ægir", table: 2, nextTo: null },
    { name: "Øyvind", table: 4, nextTo: "Emma K" },
    { name: "Åse", table: 1, nextTo: "Emma S" },
  ]);
});

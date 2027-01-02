import * as THREE from "three";
import { expect, test } from "vitest";
import { ENDING, endOf, jumpsOf, momentOf } from "./jump";
import { chance, groups, horseshoe, madeUpPlan, rows } from "./made-up-rooms";
import { landingOrder } from "./order";
import type { Plan } from "./seats";

const jumpsIn = (plan: Plan, seed = 1) => jumpsOf(plan, landingOrder(plan, chance(seed)));

/** Who sits where when the film is over, and which way they look, in metres from the room's corner. */
function seatedIn(plan: Plan, seed?: number) {
  const jumps = jumpsIn(plan, seed);
  const end = endOf(jumps);
  return new Map(
    jumps.map((jump) => {
      const { position, turn } = momentOf(jump, end + ENDING.over, end);
      const face = new THREE.Vector3(0, 0, 1).applyQuaternion(turn);
      return [
        jump.name,
        {
          x: position.x + plan.room.width / 200,
          y: position.z + plan.room.depth / 200,
          face: [face.x, face.z],
        },
      ];
    }),
  );
}

const one = (table: Plan["tables"][number]): Plan => ({
  room: { width: 800, depth: 600 },
  tables: [table],
});

test.each([
  // The board is at the top. Someone who looks at it has the first seat on the left.
  { angle: 0, first: [1.7, 3.275], second: [2.3, 3.275], face: [0, -1] },
  // Turned a quarter clockwise they look to the right, and the first one is closest to the board.
  { angle: 90, first: [1.725, 2.7], second: [1.725, 3.3], face: [1, 0] },
  { angle: 180, first: [2.3, 2.725], second: [1.7, 2.725], face: [0, 1] },
  { angle: 270, first: [2.275, 3.3], second: [2.275, 2.7], face: [-1, 0] },
  {
    angle: 45,
    first: [1.5934, 2.9823],
    second: [2.0177, 3.4066],
    face: [Math.SQRT1_2, -Math.SQRT1_2],
  },
])("two at a table that is turned $angle degrees", ({ angle, first, second, face }) => {
  const seats = seatedIn(one({ x: 200, y: 300, angle, names: ["Alma", "Noah"] }));
  for (const [who, [x, y]] of [
    ["Alma", first],
    ["Noah", second],
  ] as const) {
    const seat = seats.get(who)!;
    expect(seat.x, who).toBeCloseTo(x!, 2);
    expect(seat.y, who).toBeCloseTo(y!, 2);
    expect(seat.face[0], who).toBeCloseTo(face[0]!, 3);
    expect(seat.face[1], who).toBeCloseTo(face[1]!, 3);
  }
});

/** The middle of the table and its chairs is closer to those who sit there than any other table is. */
function expectOwnSeats(plan: Plan, seed: number) {
  const seats = seatedIn(plan, seed);
  const names = plan.tables.flatMap((table) => table.names).filter((name) => name !== null);
  expect([...seats.keys()].toSorted(), `room ${seed}`).toEqual(names.toSorted());
  for (const { x, y, angle = 0, names: pair } of plan.tables) {
    for (const [side, name] of pair.entries()) {
      if (name === null) continue;
      const seat = seats.get(name)!;
      const [dx, dy] = [seat.x - x / 100, seat.y - y / 100];
      const turned = (angle * Math.PI) / 180;
      // Turned back, so the table faces the board.
      const along = dx * Math.cos(turned) + dy * Math.sin(turned);
      const behind = dy * Math.cos(turned) - dx * Math.sin(turned);
      const where = `${name} in room ${seed}`;
      expect(along, where).toBeCloseTo(side === 0 ? -0.3 : 0.3, 5);
      expect(behind, where).toBeCloseTo(0.275, 5);
      expect(seat.face[0], where).toBeCloseTo(Math.sin(turned), 5);
      expect(seat.face[1], where).toBeCloseTo(-Math.cos(turned), 5);
    }
  }
}

test("everyone ends in their own seat, in rows, a horseshoe, groups of four and 3,000 other rooms", () => {
  for (const [i, plan] of [rows, horseshoe, groups].entries()) expectOwnSeats(plan, i);
  for (let seed = 1; seed <= 3000; seed++) expectOwnSeats(madeUpPlan(seed), seed);
});

test("the tables land in a random order, two by two, and so do the two at a table", () => {
  const orders = Array.from({ length: 400 }, (_, seed) => landingOrder(rows, chance(seed)));
  const firsts = new Map<string, number>();
  for (const order of orders) {
    expect(new Set(order.map(({ name }) => name)).size).toBe(24);
    for (let i = 0; i < order.length; i += 2) expect(order[i]!.table).toBe(order[i + 1]!.table);
    firsts.set(order[0]!.name, (firsts.get(order[0]!.name) ?? 0) + 1);
  }
  // All of the 24 are first now and then, and nobody much more often than the others.
  expect(firsts.size).toBe(24);
  expect(Math.max(...firsts.values())).toBeLessThan(45);
});

test("someone who is alone at a table lands in the same rhythm as the others", () => {
  const plan: Plan = {
    ...rows,
    tables: rows.tables.map((table, i) => (i % 2 ? table : { ...table, names: ["Bo", null] })),
  };
  const lands = jumpsIn(plan).map(({ pair, land }) => [pair, land] as const);
  const starts = [...new Map(lands.toReversed()).values()].toSorted((a, b) => a - b);
  expect(starts).toHaveLength(12);
  for (const [i, start] of starts.slice(1).entries()) expect(start - starts[i]!).toBeCloseTo(1.75);
});

test("a class of 100 still jumps in time, and the film is at most a minute and a half", () => {
  const plan: Plan = {
    room: { width: 1400, depth: 1400 },
    tables: Array.from({ length: 50 }, (_, i) => ({
      x: 100 + (i % 8) * 150,
      y: 100 + Math.floor(i / 8) * 150,
      names: [`a${i}`, `b${i}`],
    })),
  };
  const jumps = jumpsIn(plan);
  expect(jumps).toHaveLength(100);
  for (const { exit, open, land } of jumps) {
    expect(open - exit).toBeGreaterThan(5);
    expect(land - open).toBeGreaterThan(10);
  }
  expect(endOf(jumps) + ENDING.over).toBeLessThan(90);
});

test("nobody goes through a wall on the way in, also when a table stands against it", () => {
  for (const plan of [
    rows,
    horseshoe,
    groups,
    ...Array.from({ length: 60 }, (_, i) => madeUpPlan(i)),
  ])
    for (const jump of jumpsIn(plan))
      for (let t = jump.land - 4; t < jump.land; t += 0.05) {
        const { x, y, z } = momentOf(jump, t, Infinity).position;
        // The feet are 0.95 under the hips, and the walls are 3.1 metres high.
        if (y - 0.95 > 3.1) continue;
        expect(Math.abs(x)).toBeLessThan(plan.room.width / 200 - 0.1);
        expect(Math.abs(z)).toBeLessThan(plan.room.depth / 200 - 0.1);
      }
});

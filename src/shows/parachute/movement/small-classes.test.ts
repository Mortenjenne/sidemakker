import * as THREE from "three";
import { expect, test } from "vitest";
import { direct } from "./camera";
import { endOf, jumpsOf, type Jump } from "./jump";
import { groups, horseshoe, madeUpPlan, rows } from "./made-up-rooms";
import type { Landing } from "./order";
import type { Plan } from "./seats";

type Seat = readonly [table: number, side: number];

/** Only these seats are taken, and they land in this order. */
function landAt(plan: Plan, ...seats: Seat[]) {
  const pairs = [...new Set(seats.map(([table]) => table))];
  const order = seats.map(([table, side]): Landing => ({
    name: `Elev ${table}-${side}`,
    table,
    side,
    pair: pairs.indexOf(table),
  }));
  return jumpsOf(plan, order);
}

/** The camera when `jump` touches the chair, and where on the screen that is: -1 to 1 is inside. */
function seenLanding(plan: Plan, jumps: readonly Jump[], jump: Jump) {
  const camera = new THREE.PerspectiveCamera(55, 16 / 9, 0.1, 6000);
  direct(camera, jump.land, jumps, endOf(jumps), plan.room);
  camera.updateMatrixWorld();
  return { at: camera.position, on: jump.seat.clone().project(camera) };
}

function expectSeen(plan: Plan, jumps: readonly Jump[], where: string) {
  for (const jump of jumps) {
    const { at, on } = seenLanding(plan, jumps, jump);
    expect(Math.abs(on.x), where).toBeLessThan(0.9);
    expect(Math.abs(on.y), where).toBeLessThan(0.9);
    expect(on.z, where).toBeLessThan(1);
    expect(at.distanceTo(jump.seat), `${where}: too close`).toBeGreaterThan(1.3);
  }
}

test.each(Object.entries({ rows, horseshoe, groups }))(
  "two students at different tables are both seen when they land: %s",
  (_, plan) => {
    for (const one of plan.tables.keys())
      for (const other of plan.tables.keys())
        if (one !== other) expectSeen(plan, landAt(plan, [one, 0], [other, 1]), `${one}, ${other}`);
  },
);

test("one student, or two at the same table, are seen close by wherever the table stands", () => {
  const rooms = [
    rows,
    horseshoe,
    groups,
    ...Array.from({ length: 200 }, (_, i) => madeUpPlan(i + 1)),
  ];
  for (const [i, plan] of rooms.entries())
    for (const table of plan.tables.keys())
      for (const seats of [
        [[table, 0]],
        [[table, 1]],
        [
          [table, 1],
          [table, 0],
        ],
      ] as Seat[][]) {
        const jumps = landAt(plan, ...seats);
        const where = `table ${table} in room ${i}`;
        expectSeen(plan, jumps, where);
        const { at } = seenLanding(plan, jumps, jumps.at(-1)!);
        expect(at.distanceTo(jumps[0]!.seat), where).toBeLessThan(5.5);
        // Not inside a wall, which are 3.1 metres high.
        if (at.y < 3.1) {
          expect(Math.abs(at.x), where).toBeLessThan(plan.room.width / 200);
          expect(Math.abs(at.z), where).toBeLessThan(plan.room.depth / 200);
        }
      }
});

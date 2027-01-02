import * as THREE from "three";
import { expect, test } from "vitest";
// Written down from the tryout. After this the class is on its way to seats of its own.
import before from "./before-the-move.json";
import { direct } from "./camera";
import { ENDING, endOf, jumpsOf, momentOf, type Moment } from "./jump";
import { chance, groups, horseshoe, madeUpPlan, rows } from "./made-up-rooms";
import { landingOrder } from "./order";
import type { Plan } from "./seats";

const classOf = (count: number, plan: Plan = rows) => {
  const tables = plan.tables.map(({ names, ...table }, i) => ({
    ...table,
    names: names.map((name, side) => (i * 2 + side < count ? name : null)) as [string, string],
  }));
  const all = { ...plan, tables };
  // One table after the other, as in the tryout.
  const order = tables.flatMap(({ names }, table) =>
    names.flatMap((name, side) => (name === null ? [] : [{ name, table, side, pair: table }])),
  );
  return jumpsOf(all, order);
};
const lens = () => new THREE.PerspectiveCamera(55, 16 / 9, 0.1, 6000);

/** The bones that say how a body is held, as one row of numbers. */
const joints = ({ body }: Moment) => Object.values(body).flat();

test.each(Object.entries(before))(
  "the plane and the dive are as the user approved them: %s",
  (key, then) => {
    const [count, t] = key.split("@").map(Number) as [number, number];
    const jumps = classOf(count);
    const camera = lens();
    const inside = direct(camera, t, jumps, endOf(jumps), rows.room);
    const view = [...camera.position.toArray(), ...camera.quaternion.toArray(), camera.fov, inside];
    then.camera.forEach((number, n) => expect(view[n], `camera ${n}`).toBeCloseTo(number, 4));
    for (const [who, numbers] of Object.entries(then.people)) {
      const moment = momentOf(jumps[Number(who)]!, t, endOf(jumps) + ENDING.cheer);
      const { position, turn, canopy } = moment;
      const now = [...position.toArray(), ...turn.toArray(), canopy, ...joints(moment)];
      expect(now.length).toBe(numbers.length);
      numbers.forEach((number, n) => expect(now[n], `jumper ${who}, ${n}`).toBeCloseTo(number, 4));
    }
  },
);

const canopyTurnOf = ({ turn, canopyTurn = turn }: Moment) => canopyTurn;

// The show is played with 60 pictures a second.
const STEP = 1 / 60;

/**
 * Goes through the film one picture at a time. Tells how far a place is from where the two pictures
 * before it point. A speed alone wouldn't do, because the fastest fall is nearly two metres a picture.
 */
function* picturesOf<T>(end: number, at: (t: number) => T, placeOf: (one: T) => THREE.Vector3) {
  let [older, last] = [at(0), at(STEP)];
  for (let t = 2 * STEP; t < end + ENDING.over; t += STEP) {
    const now = at(t);
    const expected = placeOf(last).clone().multiplyScalar(2).sub(placeOf(older));
    yield { t, now, last, off: placeOf(now).distanceTo(expected) };
    [older, last] = [last, now];
  }
}

/** Also tables that are turned in any way, students who are alone at one, and a random order. */
const made = Array.from({ length: 8 }, (_, i) => i + 1).map(
  (seed) =>
    [
      `room ${seed}`,
      jumpsOf(madeUpPlan(seed), landingOrder(madeUpPlan(seed), chance(seed))),
    ] as const,
);

test.each([
  ["rows", classOf(24, rows)] as const,
  ["horseshoe", classOf(24, horseshoe)] as const,
  ["groups", classOf(24, groups)] as const,
  ...made,
])("no student jumps from one place or turn to another between two pictures: %s", (_, jumps) => {
  // With more of them than the plane is made for, some push off in the middle of a step.
  const step = jumps.length > 24 ? 0.14 : 0.12;
  const end = endOf(jumps);
  for (const jump of jumps) {
    const moments = picturesOf(
      end,
      (t) => momentOf(jump, t, end),
      ({ position }) => position,
    );
    for (const { t, now, last, off } of moments) {
      const where = `jumper ${jump.i} at ${t.toFixed(2)}`;
      // Everything is slow from a little before the landing, so even a small jump would be seen.
      const isSlow = t > jump.land - 3;
      expect(off, where).toBeLessThan(isSlow ? 0.01 : step);
      expect(now.turn.angleTo(last.turn), where).toBeLessThan(isSlow ? 0.02 : 0.15);
      if (now.canopy > 0 && last.canopy > 0)
        expect(canopyTurnOf(now).angleTo(canopyTurnOf(last)), where).toBeLessThan(0.05);
      expect(Math.abs(now.canopy - last.canopy), where).toBeLessThan(0.05);
      const were = joints(last);
      const most = Math.max(...joints(now).map((joint, n) => Math.abs(joint - were[n]!)));
      expect(most, where).toBeLessThan(0.4);
    }
  }
});

test.each([1, 2, 24])("the camera never cuts, with %i in the air", (count) => {
  const jumps = classOf(count);
  const end = endOf(jumps);
  const cameraAt = (t: number) => {
    const camera = lens();
    direct(camera, t, jumps, end, rows.room);
    return camera;
  };
  for (const { t, now, last, off } of picturesOf(end, cameraAt, ({ position }) => position)) {
    const where = `at ${t.toFixed(2)}`;
    expect(off, where).toBeLessThan(0.08);
    expect(now.quaternion.angleTo(last.quaternion), where).toBeLessThan(0.06);
  }
});

test("a moment is the same whichever moment was asked for before it", () => {
  const [first, again] = [classOf(24)[7]!, classOf(24)[7]!];
  for (const t of [50, 3, 28, 12]) momentOf(first, t, 60);
  expect(momentOf(first, 20, 60)).toEqual(momentOf(again, 20, 60));
});

test("the camera ends straight above the room, where the page draws it", () => {
  const jumps = classOf(24);
  const end = endOf(jumps);
  const camera = lens();
  // The drawing is a third of the screen wide, a little to the left and down.
  direct(camera, end + ENDING.over, jumps, end, rows.room, { x: 0.4, y: 0.55, width: 0.3 });
  camera.updateMatrixWorld();
  const onScreen = (x: number, z: number) => {
    const at = new THREE.Vector3(x, 0, z).project(camera);
    return [(at.x + 1) / 2, (1 - at.y) / 2];
  };
  const [left, top] = onScreen(-4, -4);
  const [right, bottom] = onScreen(4, 4);
  expect(left).toBeCloseTo(0.25, 2);
  expect(right).toBeCloseTo(0.55, 2);
  // As high as it is wide, on a screen of 16 to 9.
  expect(top).toBeCloseTo(0.55 - (0.15 * 16) / 9, 2);
  expect(bottom).toBeCloseTo(0.55 + (0.15 * 16) / 9, 2);
});

// Where every jumper is, which way they are turned and what their body does, at any time.
// It depends on nothing but the time, so the show can start anywhere and always looks the same.
import type * as THREE from "three";
import { UP, V } from "./curves";
import { dive } from "./dive";
import { underCanopy } from "./glide";
import { inPlane } from "./in-plane";
import { CABIN, HIPS, RUN, SPEED, floorAt, planeAt } from "./plane-path";
import type { Body } from "./poses";
import { SITTING, seated } from "./seated";
import type { Landing } from "./order";
import { labelOf, numberOf, seatOf, turnOf, type Plan } from "./seats";

const FIRST_JUMP = 8.2;
/** How high the canopy flies above the shoulders. */
export const LINES = 4.1;

/** Someone at one moment. */
export type Moment = {
  position: THREE.Vector3;
  turn: THREE.Quaternion;
  body: Body;
  /** How far the parachute is open: 0 is in its bag, and it is a little more than 1 when it pops. */
  canopy: number;
  /** Which way the parachute is turned, when it isn't the way of the one who hangs in it. */
  canopyTurn?: THREE.Quaternion;
};

/** Everything that is decided about a jump before it begins. */
export type Jump = ReturnType<typeof jumpOf>;

/** Everyone is out in time to fall together, and the last table lands before the class gets tired. */
const MOST = { running: 4, landing: 44 };
const pace = (usual: number, most: number, steps: number) => Math.min(usual, most / steps);

/** The times when jumper number `i` jumps out, opens the parachute and lands. */
function timesOf(i: number, landsSecond: boolean, pair: number, all: Everyone) {
  return {
    exit:
      FIRST_JUMP + Math.floor(i / 2) * pace(0.3, MOST.running, all.jumpers / 2) + (i % 2) * 0.08,
    // The last ones dive faster and catch up, so the whole class falls together before they open.
    open: 17 + i * 0.045,
    land: 32 + pair * pace(1.75, MOST.landing, all.pairs) + (landsSecond ? 0.55 : 0),
  };
}

/** Where they are when they have caught up, when they open, and when they hang under the parachute. */
function placesOf(i: number) {
  const round = i * 2.4 + 0.6;
  const out = i === 0 ? 0 : 3 + i * 0.4;
  const near = i === 0 ? 0 : 2.2 + i * 0.3;
  // Over the lake, a little west of the school.
  const opening = V(
    Math.cos(round) * out - 48,
    140 + ((i * 7) % 24) * 0.7,
    Math.sin(round) * out - 78,
  );
  return {
    together: V(
      Math.cos(round) * near - 63,
      140 + 44 * 3 + ((i * 7) % 24) * 0.4,
      Math.sin(round) * near - 90,
    ),
    opening,
    // Then they spread out, so there is room for the parachutes.
    hanging: opening
      .clone()
      .add(V(5 + Math.cos(round) * out * 1.3, -45, 3 + Math.sin(round) * out * 1.3)),
  };
}

/** How many jump, and how many tables they land at. */
type Everyone = { jumpers: number; pairs: number };

/** In two rows, closer together when there are more of them than the plane has space for. */
function standOf(i: number, { jumpers }: Everyone) {
  const gap = pace(CABIN.gap, CABIN.long, jumpers / 2);
  return V(CABIN.first + Math.floor(i / 2) * gap, 0, (i % 2 ? 1 : -1) * CABIN.side);
}

function jumpOf(
  plan: Plan,
  { name, table, side, pair }: Landing,
  i: number,
  isSecond: boolean,
  all: Everyone,
) {
  const stands = plan.tables[table]!;
  const times = timesOf(i, isSecond, pair, all);
  const places = placesOf(i);
  const stand = standOf(i, all);
  const seat = seatOf(plan.room, stands, side).setY(SITTING);
  // They come in from each their own side, so two parachutes over one table never touch.
  const aside = V(side ? 2.3 : -2.3, 8.2, 1.6).applyAxisAngle(UP, turnOf(stands));
  const gate = seat.clone().add(aside);
  const [dx, dz] = [places.hanging.x - gate.x, places.hanging.z - gate.z];
  return {
    i,
    name,
    side,
    pair,
    number: numberOf(plan, table),
    ...times,
    ...places,
    stand,
    /** Where they leave the ramp, and how fast. */
    edge: planeAt(times.exit).add(V(CABIN.edge, floorAt(CABIN.edge) + HIPS, stand.z * 0.8)),
    speed: V(SPEED - RUN, 1.5, Math.sign(stand.z) * 1.4),
    seat,
    /** Which way the chair faces, as an angle from x towards z. */
    faces: -Math.PI / 2 - turnOf(stands),
    /** Where the name lies when the room has become a drawing. */
    label: labelOf(plan.room, stands, side),
    /** Where they stop gliding around the school and come down through the roof. */
    gate,
    /** Where they begin to glide, seen from the gate. */
    round: Math.atan2(dz, dx),
    radius: Math.hypot(dx, dz),
  };
}

/** Everyone's jump, in the order they land. */
export function jumpsOf(plan: Plan, order: readonly Landing[]): Jump[] {
  const all = { jumpers: order.length, pairs: (order.at(-1)?.pair ?? 0) + 1 };
  return order.map((landing, i) =>
    jumpOf(plan, landing, i, order[i - 1]?.pair === landing.pair, all),
  );
}

/**
 * What happens when everyone is down, in seconds after the last one landed. The names are back when the
 * room has begun to become a drawing, and lie in their places a little before it is flat.
 */
export const ENDING = { cheer: 0.4, drawing: 6.2, names: 7.4, laid: 9.2, flat: 9.6, over: 9.9 };

/** When everyone sits at the same table, everything is seen close by. */
export const isWholeClass = (jumps: readonly Jump[]) =>
  jumps.some(({ pair }) => pair !== jumps[0]!.pair);

/** When the last one has landed. */
export const endOf = (jumps: readonly Jump[]) => Math.max(...jumps.map(({ land }) => land));

/** `everyone` is when they all cheer together. */
export function momentOf(jump: Jump, t: number, everyone: number): Moment {
  if (t < jump.exit) return inPlane(jump, t);
  if (t < jump.open) return dive(jump, t);
  if (t < jump.land) return underCanopy(jump, t);
  return seated(jump, t, everyone);
}

/** The canopy's middle, above the shoulders of someone who hangs in it. */
export function canopyOver({ position, turn, canopy, canopyTurn = turn }: Moment) {
  const above = V(0, 0.32 + LINES * (0.45 + 0.55 * Math.min(1, canopy)), 0);
  return position.clone().add(above.applyQuaternion(canopyTurn));
}

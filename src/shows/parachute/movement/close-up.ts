// The landing when everyone who jumps sits at the same table: close by, a little in front of them.
import * as THREE from "three";
import type { Room } from "../../../room/room";
import { UP, V, ease } from "./curves";
import type { Jump } from "./jump";
import { sizeOf } from "./seats";

/** The camera doesn't come closer to a wall than this, in metres. */
const WALL = 0.4;

/** From one side of someone who sits, and as far in front. It goes up where a wall is in the way. */
function beside(middle: THREE.Vector3, { faces }: Jump, room: Room, offset: THREE.Vector3) {
  const { width, depth } = sizeOf(room);
  const at = offset
    .clone()
    .applyAxisAngle(UP, -Math.PI / 2 - faces)
    .add(middle);
  const inside = at.clone();
  inside.x = THREE.MathUtils.clamp(at.x, WALL - width / 2, width / 2 - WALL);
  inside.z = THREE.MathUtils.clamp(at.z, WALL - depth / 2, depth / 2 - WALL);
  const lost = inside.distanceTo(at);
  return { at: inside.setY(at.y + lost), lost };
}

/** Down to them from `start`, on the side where there is the most space. */
export function closeUp(t: number, jumps: readonly Jump[], start: number, room: Room) {
  const lead = jumps[0]!;
  const middle = V(0, 0, 0);
  for (const { seat } of jumps) middle.addScaledVector(seat, 1 / jumps.length);
  middle.y = 0;
  const near = (side: number) => beside(middle, lead, room, V(side * 2.3, 1.5, -0.6));
  const side = near(1).lost <= near(-1).lost ? 1 : -1;
  const far = beside(middle, lead, room, V(side * 3.5, 4.6, 4.4)).at;
  const s = ease(t, start, lead.land + 1);
  const above = 2.6 * (1 - ease(t, start, lead.land));
  return { from: far.lerp(near(side).at, s), to: middle.setY(lead.seat.y + 0.42 + above), fov: 50 };
}

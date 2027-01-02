// Everyone who jumps, the plane they jump from, and their names.
import * as THREE from "three";
import { ease } from "../movement/curves";
import { ENDING, canopyOver, endOf, jumpOf, momentOf } from "../movement/jump";
import { TIMES, planeAt } from "../movement/plane-path";
import { nameTags } from "../name-tags";
import { buildPlane } from "../plane/plane";
import { Crowd } from "./crowd";
import { Parachutes } from "./parachutes";

const AWAY = new THREE.Vector3(0, -9999, 0);

/** Yellow first, and then around the circle in steps that keep neighbours far apart. */
const colourOf = (i: number) =>
  new THREE.Color().setHSL((0.135 + i * 0.381966) % 1, 0.86, i % 2 ? 0.5 : 0.53);

/** `round` is how round their helmets are. */
export function classInTheAir(model: THREE.Object3D, names: readonly string[], round: number) {
  const plane = buildPlane();
  const jumps = names.map((_, i) => jumpOf(i));
  const colours = jumps.map(({ i }) => colourOf(i));
  const crowd = new Crowd(model, colours, round);
  const parachutes = new Parachutes(colours);
  const end = endOf(jumps);
  const tags = nameTags(names, jumps, end);
  return {
    jumps,
    end,
    objects: [plane.group, crowd.group, parachutes.group, tags.group],
    drawAt(t: number) {
      plane.group.position.copy(planeAt(t));
      // By then it is out of sight.
      plane.group.visible = t < 26;
      plane.set(ease(t, ...TIMES.door), ease(t, ...TIMES.lamp), t);
      for (const jump of jumps) {
        const now = momentOf(jump, t, end + ENDING.cheer);
        const over = now.canopy > 0 ? canopyOver(now) : AWAY;
        crowd.place(jump.i, now.position, now.turn, now.body);
        parachutes.place(jump.i, over, now.canopyTurn ?? now.turn, now.canopy);
      }
      crowd.done();
      parachutes.done();
      tags.drawAt(t);
    },
  };
}

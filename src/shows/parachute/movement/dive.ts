// Falling, from the ramp until the parachute opens.
import { UP, V, around, ease, facing, way } from "./curves";
import { blend } from "./figure";
import { BACK } from "./in-plane";
import type { Jump, Moment } from "./jump";
import { POSES } from "./poses";

/** How everyone falls when they have caught up, and from when. */
export const FALLING = V(5, -44, 4);
const TOGETHER = 14;

/** First everyone catches up with the first ones, and then they fall side by side. */
function placeOf({ edge, speed, together, opening, exit, open }: Jump, t: number) {
  return t < TOGETHER
    ? way([edge, speed], [together, FALLING], TOGETHER - exit, t - exit)
    : way([together, FALLING], [opening, FALLING], open - TOGETHER, t - TOGETHER);
}

/**
 * One long roll forwards: out over the edge, flat on the air, and on until the head points down.
 * They turn halfway around themselves on the way, so that they look down when they open.
 */
function turnOf({ i, exit, open }: Jump, t: number) {
  const since = t - exit;
  const pull = ease(t, open - 1.1, open);
  const over = ease(since, 0, 1.1) * 0.5 + ease(since, 1.4, 2.9) * 0.43 + pull * 0.57;
  const steady = ease(since, 1.2, 2.6) * (1 - ease(t, open - 1.3, open - 0.2));
  const roll =
    ease(since, 2.7, 4.5) * Math.PI * (i % 4 === 0 ? 3 : 1) +
    Math.sin(t * 0.8 + i * 1.3) * 0.5 * steady;
  return around(V(0, 0, 1), over * Math.PI)
    .multiply(facing(UP, BACK))
    .multiply(around(UP, roll));
}

function bodyOf({ i, exit, open }: Jump, t: number) {
  const since = t - exit;
  const leaping = blend(POSES.push, POSES.leap, ease(since, -0.07, 0.16));
  let body = blend(leaping, POSES.fall, ease(since, 0.3, 1.1));
  body = blend(body, POSES.dive, ease(since, 1.8, 2.9));
  body = blend(body, POSES.pull, ease(t, open - 0.85, open - 0.1));
  // The wind tugs at arms and legs.
  const windy = ease(since, 0, 0.4) * (1 - ease(t, open - 0.5, open));
  const tug = (n: number) => Math.sin(t * (17 + n * 3.1) + i * 2 + n) * 0.035 * windy;
  body.armL[1] += tug(1);
  body.armR[1] += tug(2);
  body.kneeL += tug(3) * 1.6;
  body.kneeR += tug(4) * 1.6;
  body.legL[0] += tug(5);
  return body;
}

export const dive = (jump: Jump, t: number): Moment => ({
  position: placeOf(jump, t),
  turn: turnOf(jump, t),
  body: bodyOf(jump, t),
  canopy: 0,
});

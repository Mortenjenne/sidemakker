// In the chair: a small bounce, a cheer, and a cheer with the whole class.
import { UP, V, ease, facing } from "./curves";
import { blend } from "./figure";
import type { Jump, Moment } from "./jump";
import { POSES } from "./poses";
import { SEAT_HEIGHT } from "./seats";

/** How high the hips are in a chair. */
export const SITTING = SEAT_HEIGHT + 0.1;

export function seated({ i, land, seat, faces }: Jump, t: number, everyone: number): Moment {
  const since = t - land;
  // The chair gives a little under the weight.
  const give = Math.exp(-since * 5) * Math.sin(since * 14) * 0.035;
  const happy = Math.max(
    ease(since, 0.35, 0.8) * (1 - ease(since, 1.5, 2.2)),
    ease(t, everyone, everyone + 0.5) * (1 - ease(t, everyone + 5, everyone + 5.9)),
  );
  const body = blend(POSES.sit, POSES.cheer, happy);
  if (happy > 0) {
    body.armL[1] += Math.sin(t * 9 + i) * 0.16 * happy;
    body.armR[1] += Math.sin(t * 9 + i + 1) * 0.16 * happy;
  }
  body.neck += Math.sin(t * 0.8 + i * 1.7) * 0.05;
  return {
    position: seat.clone().setY(SITTING - give),
    turn: facing(UP, V(Math.cos(faces), 0, Math.sin(faces))),
    body,
    canopy: 0,
  };
}

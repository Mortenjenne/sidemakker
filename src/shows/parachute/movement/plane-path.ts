// The way the plane flies, and the cabin that the class stands in.
import { V } from "./curves";

const HEIGHT = 380;
export const SPEED = 42;
/** How fast they run down the ramp. */
export const RUN = 5.4;
/** How high the hips are in the middle of a leap. */
export const HIPS = 0.93;

/** When the ramp opens, and when the lamp turns green. */
export const TIMES = { door: [3, 6], lamp: [6.2, 6.7] } as const;

/** Inside the plane: where the first two stand, how long the rows can be, and where the ramp begins and ends. */
export const CABIN = {
  first: -5,
  gap: 0.68,
  long: 8.2,
  side: 0.8,
  hinge: -6.2,
  edge: -10.4,
  slope: 0.14,
};
export const floorAt = (x: number) => Math.min(0, (x - CABIN.hinge) * CABIN.slope);

/** The middle of the plane's floor. */
export const planeAt = (t: number) => V((t - 15.6) * SPEED, HEIGHT + Math.sin(t * 0.9) * 0.15, 0);

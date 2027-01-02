// The small sums that every movement is made of.
import * as THREE from "three";

export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
export const clamp = (n: number) => Math.min(1, Math.max(0, n));

/** From 0 to 1 between two times, soft at both ends. */
export const ease = (t: number, from: number, to: number) => {
  const s = clamp((t - from) / (to - from));
  return s * s * (3 - 2 * s);
};

/** A place, and how fast and which way it is left or reached. */
type Passing = readonly [place: THREE.Vector3, speed: THREE.Vector3];

/** A smooth way from one place and speed to another. */
export function way([p0, v0]: Passing, [p1, v1]: Passing, seconds: number, t: number) {
  const s = clamp(t / seconds);
  const s2 = s * s;
  const s3 = s2 * s;
  return V(0, 0, 0)
    .addScaledVector(p0, 2 * s3 - 3 * s2 + 1)
    .addScaledVector(v0, (s3 - 2 * s2 + s) * seconds)
    .addScaledVector(p1, -2 * s3 + 3 * s2)
    .addScaledVector(v1, (s3 - s2) * seconds);
}

/** Turned so the head points along `head` and the face along `face`. */
/** Turned so the head points along `head` and the face along `face`. */
export function facing(head: THREE.Vector3, face: THREE.Vector3) {
  const up = head.clone().normalize();
  const side = up.clone().cross(face).normalize();
  const front = side.clone().cross(up);
  return new THREE.Quaternion().setFromRotationMatrix(
    new THREE.Matrix4().makeBasis(side, up, front),
  );
}

export const UP = V(0, 1, 0);

/** A turn of `angle` around one direction. */
export const around = (axis: THREE.Vector3, angle: number) =>
  new THREE.Quaternion().setFromAxisAngle(axis, angle);

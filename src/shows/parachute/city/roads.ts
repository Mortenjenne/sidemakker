import * as THREE from "three";
import type { At } from "../look/shapes";
import type { Point } from "./map";
import type { Pile } from "./pile";

/** A road as a ribbon of a given width along its middle line. */
export function ribbon(
  pile: Pile,
  line: readonly Point[],
  wide: number,
  y: number,
  colour: THREE.Color,
) {
  const edges = line.map(([x, z], i): [At, At] => {
    const [ax, az] = line[Math.max(0, i - 1)]!;
    const [bx, bz] = line[Math.min(line.length - 1, i + 1)]!;
    const long = Math.hypot(bx - ax, bz - az) || 1;
    const [sx, sz] = [((bz - az) / long) * (wide / 2), ((ax - bx) / long) * (wide / 2)];
    return [
      [x + sx, y, z + sz],
      [x - sx, y, z - sz],
    ];
  });
  for (let i = 1; i < edges.length; i++) {
    const [before, now] = [edges[i - 1]!, edges[i]!];
    pile.quad(before[1], now[1], now[0], before[0], colour);
  }
}

/** Every `step` metres along a line: where it is, and which way the line goes there. */
export function along(line: readonly Point[], step: number, start = step / 2) {
  const places: { x: number; z: number; dx: number; dz: number }[] = [];
  let left = start;
  for (let i = 1; i < line.length; i++) {
    const [[ax, az], [bx, bz]] = [line[i - 1]!, line[i]!];
    const long = Math.hypot(bx - ax, bz - az);
    const [dx, dz] = [(bx - ax) / long, (bz - az) / long];
    for (; left < long; left += step) places.push({ x: ax + dx * left, z: az + dz * left, dx, dz });
    left -= long;
  }
  return places;
}

/** Flat things on the ground lie on top of each other in this order, also seen from far away. */
export const layer = (n: number) => ({
  polygonOffset: true,
  polygonOffsetFactor: -n,
  polygonOffsetUnits: -n * 2,
  vertexColors: true,
});

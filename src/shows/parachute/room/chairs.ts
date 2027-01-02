import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { joined, many, steel, tube, type Place } from "../look/shapes";

/** A shell of bent wood on a frame of steel, as in every Danish school. The seat is at `height`. */
export function chairs(parent: THREE.Object3D, places: readonly Place[], height: number) {
  const arc = new THREE.Shape();
  arc.absarc(0, 0, 0.36, Math.PI * 0.31, Math.PI * 0.69);
  arc.absarc(0, 0, 0.345, Math.PI * 0.69, Math.PI * 0.31, true);
  const back = new THREE.ExtrudeGeometry(arc, {
    depth: 0.24,
    bevelEnabled: false,
    curveSegments: 14,
  })
    .rotateX(-Math.PI / 2)
    .rotateX(0.1)
    .rotateY(Math.PI)
    .translate(0, height + 0.2, -0.15);
  const seat = new RoundedBoxGeometry(0.41, 0.022, 0.4, 2, 0.01).translate(0, height - 0.02, 0);
  const frame = [-1, 1].flatMap((side) => [
    tube(
      [
        [side * 0.17, 0, 0.2],
        [side * 0.17, height - 0.05, 0.13],
        [side * 0.17, height - 0.04, -0.13],
        [side * 0.18, 0, -0.2],
      ],
      0.011,
    ),
    tube(
      [
        [side * 0.17, height - 0.04, 0.05],
        [side * 0.17, height, 0.2],
        [side * 0.15, height + 0.38, 0.215],
      ],
      0.01,
    ),
  ]);
  const wood = new THREE.MeshStandardMaterial({ color: 0xffc400, roughness: 0.42 });
  many(parent, joined([seat, back]), wood, places);
  many(parent, joined(frame), steel(), places);
}

// The old workers' row houses beside the school: long rows of narrow yellow brick houses with red
// bands, slate roofs and a gable in every roof, small gardens in front and yards behind.
import * as THREE from "three";
import { joined, many, type Place } from "../look/shapes";
import type { AreaMap } from "../city/map";
import type { Detail } from "../detail";
import { crown, foliage, planted } from "../surroundings/trees";
import { back, end, front, gable } from "./fronts";
import { laidOut } from "./gardens";
import { HALF } from "./measures";
import { boards, hedge, slatePicture } from "./patterns";
import { endWall, gableSides, gableWall, slates, wall } from "./shapes";

type Things = ReturnType<typeof laidOut>;

/** Everything of one kind in all the rows, each in its own place. */
function placed(
  group: THREE.Group,
  shape: THREE.BufferGeometry,
  material: THREE.Material,
  places: readonly Place[],
  colours?: readonly number[],
) {
  const mesh = many(group, shape, material, places, colours);
  mesh.frustumCulled = false;
  return mesh;
}

function houses(group: THREE.Group, { homes, ends, chimneys }: Things) {
  // Four fronts are enough: with the door to the left or to the right, and other doors and lights.
  const fronts = [
    front("#2f5546", 1),
    front("#6d2b28", 2),
    front("#27435f", 3),
    front("#3a3330", 4),
  ];
  const tints = [0xffffff, 0xf4e2c4, 0xffeed6, 0xe6d6bd, 0xfff6e6, 0xf2d9b4];
  fronts.forEach((material, n) => {
    const mine = homes.filter((_, i) => i % 4 === n);
    placed(group, wall(HALF, false, n % 2 === 1), material, mine, tints);
  });
  placed(group, wall(HALF, true, false), back(), homes, tints);
  placed(group, gableWall(), gable(), homes, tints);
  placed(group, slates(), slatePicture(), homes, [0xffffff, 0xe4e6ee, 0xf6ece6, 0xd9dde6]);
  const white = new THREE.MeshStandardMaterial({ color: 0xcfc4ae, roughness: 0.9 });
  placed(group, gableSides(), white, homes).castShadow = false;
  const plain = end();
  placed(group, endWall(), plain, ends[1]);
  placed(group, endWall().rotateY(Math.PI), plain, ends[0]);
  const brick = new THREE.MeshStandardMaterial({ color: 0x9a5a40, roughness: 0.95 });
  const pots = [-0.25, 0.25].map((z) =>
    new THREE.CylinderGeometry(0.1, 0.12, 0.4, 6).translate(0, 0.95, z),
  );
  placed(group, joined([new THREE.BoxGeometry(0.55, 1.5, 1.1), ...pots]), brick, chimneys);
}

function gardens(group: THREE.Group, things: Things, detail: Detail) {
  const { hedges, fences, sheds, steps, bushes, trees } = things;
  const leaves = [0xb9c79a, 0xd6d6a8, 0x9db488];
  placed(group, new THREE.BoxGeometry(0.55, 0.95, 3.5), hedge(), hedges, leaves);
  const planks = boards();
  const fence = new THREE.BoxGeometry(0.06, 1, 4.2);
  placed(group, fence, planks, fences, [0x8a7a62, 0xb9b3a4, 0x5d6a5c]);
  const shed = new THREE.BoxGeometry(2, 2, 2.2);
  placed(group, shed, planks, sheds, [0x6a5a48, 0x4f5f58, 0x7a3b30]);
  const stone = new THREE.MeshStandardMaterial({ color: 0x9c978d, roughness: 0.95 });
  placed(group, new THREE.BoxGeometry(0.8, 0.26, 1.3), stone, steps);
  const few = detail.glow ? bushes : bushes.filter((_, i) => i % 3 === 0);
  const flowers = [0x55702f, 0x6f7f3a, 0x9a5a68, 0x42582a, 0xa8883e, 0x4f6a35];
  const bush = placed(group, crown(12).scale(0.75, 0.6, 0.75), foliage(), few, flowers);
  bush.castShadow = false;
  group.add(planted(trees));
}

export function buildRows(rows: AreaMap["rows"], detail: Detail) {
  const group = new THREE.Group();
  const things = laidOut(rows);
  houses(group, things);
  gardens(group, things, detail);
  return group;
}

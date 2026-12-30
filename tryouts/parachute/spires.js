// Towers with green copper spires above the roofs of the old city. One has stairs winding up the
// outside, and one is a dome.
import * as THREE from "three";
import { gabledHouse } from "./lakes.js";
import { GROUND, surface } from "./look.js";

/** Where each one stands, how wide the tower is, how high its walls are, and the spire on top. */
const TOWERS = [
  { x: -150, z: -300, wide: 9, walls: 34, spire: 38 },
  { x: 120, z: -340, wide: 10, walls: 40, spire: 30 },
  { x: 330, z: -260, wide: 8, walls: 30, spire: 42 },
  { x: -400, z: -230, wide: 11, walls: 42, spire: 34 },
  { x: -300, z: 210, wide: 8, walls: 30, spire: 34 },
  { x: 290, z: 240, wide: 9, walls: 34, spire: 40 },
  { x: 60, z: 330, wide: 10, walls: 38, spire: 32 },
  { x: -120, z: 420, wide: 8, walls: 30, spire: 36 },
];
const WINDING = { x: -20, z: -270, wide: 10, walls: 36, spire: 36 };
const DOME = { x: 215, z: -400, wide: 34, walls: 26 };

const COPPER = new THREE.MeshStandardMaterial({ color: 0x5d9c86, roughness: 0.7 });
const BRICK = surface("brick", 2.4, { bumps: "brick-bumps", color: 0xffc9b4 });
const CHURCH = surface("brick", 2.4, { bumps: "brick-bumps", color: 0xffc9b4 });
const GOLD = new THREE.MeshStandardMaterial({ color: 0xe0b04a, roughness: 0.4, metalness: 0.5 });

export function buildSpires() {
  const group = new THREE.Group();
  const all = [...TOWERS, WINDING];
  const towers = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), BRICK, all.length);
  // A slim spire on a broader foot, both with eight sides.
  const spires = new THREE.InstancedMesh(new THREE.ConeGeometry(0.5, 1, 8), COPPER, all.length * 2);
  const place = new THREE.Matrix4();
  const turn = new THREE.Quaternion();
  all.forEach(({ x, z, wide, walls, spire }, i) => {
    const top = GROUND + walls;
    const at = (mesh, n, y, w, h) =>
      mesh.setMatrixAt(
        n,
        place.compose(new THREE.Vector3(x, y, z), turn, new THREE.Vector3(w, h, w)),
      );
    at(towers, i, GROUND + walls / 2, wide, walls);
    at(spires, i * 2, top + spire * 0.16, wide * 1.4, spire * 0.32);
    at(spires, i * 2 + 1, top + spire * 0.5, wide * 0.72, spire);
  });
  // The church that each tower belongs to.
  const naves = new THREE.InstancedMesh(gabledHouse(1.75, 0.6, 0.12), [CHURCH, COPPER], all.length);
  all.forEach(({ x, z, wide, walls }, i) => {
    const long = wide * 3.4;
    const at = new THREE.Vector3(x, GROUND, z + long / 2);
    naves.setMatrixAt(
      i,
      place.compose(at, turn, new THREE.Vector3(wide * 1.7, walls * 0.46, long)),
    );
  });
  group.add(naves, towers, spires, windingStairs(WINDING), dome(DOME));
  return group;
}

/** Four times around the spire, closer and closer to the top, with a ball at the end. */
function windingStairs({ x, z, wide, walls, spire }) {
  const points = Array.from({ length: 80 }, (_, i) => {
    const up = i / 79;
    const round = up * Math.PI * 8;
    const far = 0.6 + (1 - up) * wide * 0.42;
    return new THREE.Vector3(Math.cos(round) * far, up * spire, Math.sin(round) * far);
  });
  const stairs = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 160, 0.45, 5),
    GOLD,
  );
  const ball = new THREE.Mesh(new THREE.SphereGeometry(1.5, 10, 8), GOLD);
  ball.position.y = spire + 1;
  stairs.add(ball);
  stairs.position.set(x, GROUND + walls, z);
  return stairs;
}

function dome({ x, z, wide, walls }) {
  const group = new THREE.Group();
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(wide / 2, wide / 2, walls, 20), BRICK);
  drum.position.y = walls / 2;
  const roof = new THREE.Mesh(
    new THREE.SphereGeometry(wide / 2, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2),
    COPPER,
  );
  roof.position.y = walls;
  roof.scale.y = 1.25;
  const lantern = new THREE.Mesh(new THREE.ConeGeometry(2.4, 13, 8), COPPER);
  lantern.position.y = walls + wide * 0.625 + 6;
  group.add(drum, roof, lantern);
  group.position.set(x, GROUND, z);
  return group;
}

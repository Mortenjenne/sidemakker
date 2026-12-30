// The classroom the jumpers land in: 8 x 8 metres without a roof, on top of a made-up school.
import * as THREE from "three";

export const ROOM = 8;
const WALL = 2.6;
const TABLE = { width: 1.2, depth: 0.6, height: 0.72 };
/** How far behind the middle of the table you sit. */
const CHAIR = 0.52;
export const SEAT_HEIGHT = 0.47;

const COLUMNS = [-2.65, 0, 2.65];
const ROWS = [-2.7, -0.95, 0.8, 2.55];

/** The middle of each table. The board is at -z, and the first tables are closest to it. */
export const TABLES = ROWS.flatMap((z) => COLUMNS.map((x) => ({ x, z })));

/** Where student `i` sits: two at each table. */
export function seatOf(i) {
  const { x, z } = TABLES[Math.floor(i / 2) % TABLES.length];
  return new THREE.Vector3(x + (i % 2 ? 0.3 : -0.3), 0, z + CHAIR);
}

const matt = (color) => new THREE.MeshStandardMaterial({ color, roughness: 0.85 });

function box(parent, material, [w, h, d], [x, y, z]) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

/** The same shape at many places, drawn in one go. */
function many(parent, material, [w, h, d], places) {
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(w, h, d), material, places.length);
  const at = new THREE.Matrix4();
  places.forEach(([x, y, z], i) => mesh.setMatrixAt(i, at.makeTranslation(x, y, z)));
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

export function buildRoom() {
  const group = new THREE.Group();
  const white = matt(0xf6f7f8);
  const half = ROOM / 2;

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(ROOM, ROOM), matt(0xcfd4da));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = 0.01;
  floor.receiveShadow = true;
  group.add(floor);

  box(group, white, [ROOM + 0.5, WALL, 0.25], [0, WALL / 2, -half - 0.125]);
  box(group, white, [ROOM + 0.5, 0.9, 0.25], [0, 0.45, half + 0.125]);
  box(group, white, [0.25, WALL, ROOM], [half + 0.125, WALL / 2, 0]);
  box(group, white, [0.25, 0.9, ROOM], [-half - 0.125, 0.45, 0]);
  box(group, matt(0x15181c), [3.6, 1.2, 0.05], [0, 1.55, -half + 0.03]);

  const tableTops = TABLES.map(({ x, z }) => [x, TABLE.height, z]);
  many(group, white, [TABLE.width, 0.05, TABLE.depth], tableTops);
  const legs = TABLES.flatMap(({ x, z }) =>
    [-0.54, 0.54].map((side) => [x + side, TABLE.height / 2, z]),
  );
  many(group, matt(0x9aa1aa), [0.04, TABLE.height, 0.45], legs);

  const chairs = TABLES.flatMap((_, i) => [seatOf(i * 2), seatOf(i * 2 + 1)]);
  const yellow = matt(0xffd400);
  many(
    group,
    yellow,
    [0.42, 0.05, 0.4],
    chairs.map(({ x, z }) => [x, SEAT_HEIGHT - 0.05, z + 0.03]),
  );
  many(
    group,
    yellow,
    [0.42, 0.34, 0.05],
    chairs.map(({ x, z }) => [x, 0.78, z + 0.27]),
  );
  many(
    group,
    matt(0x3b4047),
    [0.34, 0.42, 0.3],
    chairs.map(({ x, z }) => [x, 0.2, z + 0.03]),
  );

  // Lamps low along the walls, so the room is the brightest thing in the whole city.
  const glow = new THREE.PointLight(0xffe2a0, 60, 26, 1.6);
  glow.position.set(0, 5.2, 0.4);
  group.add(glow);
  return group;
}

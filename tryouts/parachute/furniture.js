// What stands in the classroom, each made once and drawn many times.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { random, surface } from "./look.js";

const V = (x, y, z) => new THREE.Vector3(x, y, z);

/** Several shapes as one. */
export function joined(shapes) {
  return mergeGeometries(
    shapes.map((shape) => {
      const plain = shape.index ? shape.toNonIndexed() : shape;
      for (const name of Object.keys(plain.attributes))
        if (!["position", "normal", "uv"].includes(name)) plain.deleteAttribute(name);
      return plain;
    }),
  );
}

/** A bent steel tube through the given points. */
export const tube = (points, thick, pieces = 20) =>
  new THREE.TubeGeometry(
    new THREE.CatmullRomCurve3(
      points.map((at) => V(...at)),
      false,
      "catmullrom",
      0.08,
    ),
    pieces,
    thick,
    6,
  );

export function many(parent, shape, material, places, colours) {
  const mesh = new THREE.InstancedMesh(shape, material, places.length);
  const at = new THREE.Matrix4();
  const turn = new THREE.Quaternion();
  const up = V(0, 1, 0);
  places.forEach(([x, y, z, round = 0, size = 1], i) => {
    turn.setFromAxisAngle(up, round);
    mesh.setMatrixAt(i, at.compose(V(x, y, z), turn, V(size, size, size)));
    if (colours) mesh.setColorAt(i, new THREE.Color(colours[i % colours.length]));
  });
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

export const steel = () =>
  new THREE.MeshStandardMaterial({ color: 0x9aa0a8, roughness: 0.28, metalness: 0.9 });
export const oak = (color = 0xfff4e2) => surface("oak", 1.1, { color, roughness: 0.55 });

/** A shell of bent wood on a frame of steel, as in every Danish school. The seat is at `height`. */
export function chairs(parent, places, height) {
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

const matt = () => new THREE.MeshStandardMaterial({ roughness: 0.7 });

/** Tables for two, with what a class leaves on them. */
export function tables(parent, places, { width, depth, height }) {
  const top = new RoundedBoxGeometry(width, 0.028, depth, 2, 0.012).translate(0, height, 0);
  many(parent, top, oak(), places);
  const [w, d] = [width / 2 - 0.05, depth / 2 - 0.05];
  const legs = [
    ...[-w, w].flatMap((x) =>
      [-d, d].map((z) =>
        tube(
          [
            [x, 0, z],
            [x, height, z],
          ],
          0.016,
          1,
        ),
      ),
    ),
    tube(
      [
        [-w, height - 0.03, -d],
        [w, height - 0.03, -d],
      ],
      0.012,
      1,
    ),
    tube(
      [
        [-w, height - 0.03, d],
        [w, height - 0.03, d],
      ],
      0.012,
      1,
    ),
    ...[-w, w].map((x) =>
      tube(
        [
          [x, height - 0.03, -d],
          [x, height - 0.03, d],
        ],
        0.012,
        1,
      ),
    ),
  ];
  many(parent, joined(legs), steel(), places);

  const next = random(77);
  const on = (y, spread) =>
    places.flatMap(([x, , z]) =>
      [-1, 1].map((side) => [
        x + side * (0.3 + next() * spread) - 0.04,
        height + y,
        z - 0.06 - next() * 0.14,
        next() * 0.7 - 0.35,
      ]),
    );
  const book = new RoundedBoxGeometry(0.16, 0.022, 0.22, 1, 0.004);
  many(
    parent,
    book,
    matt(),
    on(0.026, 0.05),
    [0xc8443a, 0x2f6f8f, 0xe8b93a, 0x4c8a5b, 0xe9e4d8, 0x7a4f8f],
  );
  const paper = new THREE.BoxGeometry(0.21, 0.002, 0.297);
  many(parent, paper, matt(), on(0.016, 0.16), [0xf4f1ea]);
  const pencil = new THREE.CylinderGeometry(0.004, 0.004, 0.17, 6).rotateX(Math.PI / 2);
  many(parent, pencil, matt(), on(0.021, 0.2), [0xe2572b, 0x2b6de2, 0x2e9e53, 0xf0c02e]);
}

/** Low shelves full of books. */
export function shelves(parent, [x, z], length, turn) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = turn;
  parent.add(group);
  const wood = oak();
  const add = (w, h, d, px, py) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wood);
    mesh.position.set(px, py, 0);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  };
  for (const y of [0.05, 0.42, 0.8]) add(length, 0.025, 0.3, 0, y);
  const parts = Math.round(length / 0.8);
  for (let i = 0; i <= parts; i++) add(0.025, 0.78, 0.3, (i / parts - 0.5) * length, 0.42);
  const next = random(53);
  const books = [];
  for (const y of [0.065, 0.435])
    for (let at = -length / 2 + 0.05; at < length / 2 - 0.06; at += 0.03 + next() * 0.018) {
      if (next() > 0.14) books.push([at, y, 0.02, 0, 0.82 + next() * 0.35]);
      else at += 0.06;
    }
  const book = new THREE.BoxGeometry(0.03, 0.26, 0.19).translate(0, 0.13, 0);
  many(
    group,
    book,
    new THREE.MeshStandardMaterial({ roughness: 0.75 }),
    books,
    [0xb5463c, 0x3b6e8c, 0xd8a83c, 0x54805a, 0xe6dfd0, 0x6e4c80, 0x2d3440, 0xd97f4a, 0x8fb0b8],
  );
}

/** Potted plants: long leaves that bend outwards. */
export function plants(parent, places) {
  const leaf = new THREE.PlaneGeometry(0.09, 0.5, 2, 6).translate(0, 0.25, 0);
  const points = leaf.attributes.position;
  for (let i = 0; i < points.count; i++) {
    const y = points.getY(i);
    const slim = Math.sin(Math.min(1, y / 0.5 + 0.12) * Math.PI) ** 0.7;
    points.setXYZ(i, points.getX(i) * slim, y - y * y * 0.55, y * y * 1.15);
  }
  leaf.computeVertexNormals();
  const leaves = Array.from({ length: 15 }, (_, i) =>
    leaf
      .clone()
      .scale(1, 0.7 + (i % 4) * 0.16, 0.8 + (i % 3) * 0.2)
      .rotateY(i * 2.4)
      .translate(0, 0.2, 0),
  );
  const green = new THREE.MeshStandardMaterial({
    color: 0x4f7d3e,
    roughness: 0.6,
    side: THREE.DoubleSide,
  });
  many(parent, joined(leaves), green, places);
  const pot = new THREE.CylinderGeometry(0.13, 0.095, 0.21, 18).translate(0, 0.105, 0);
  many(
    parent,
    pot,
    new THREE.MeshStandardMaterial({ roughness: 0.7 }),
    places,
    [0xb9674a, 0xe9e4d8, 0x3f5e6b],
  );
}

// The parachutes and the plane.
import * as THREE from "three";

const CELLS = 9;
const DEPTH = 2.3;
/** How high the canopy flies above the shoulders. */
export const LINES = 4.1;

/** A square parachute: an arch of air-filled cells, thick in front and thin behind. */
function canopyShape() {
  const points = [];
  const faces = [];
  const profile = [
    [0.5, -0.02],
    [0.44, 0.2],
    [0.2, 0.3],
    [-0.2, 0.2],
    [-0.5, 0.02],
    [-0.2, -0.03],
    [0.2, -0.06],
  ];
  const STEPS = CELLS * 4;
  for (let i = 0; i <= STEPS; i++) {
    const side = i / STEPS - 0.5;
    const arch = side * 1.75;
    // Each cell bulges between its two seams.
    const puff = 0.72 + 0.28 * Math.abs(Math.sin((i / 4) * Math.PI));
    for (const [along, up] of profile) {
      const out = 3.2 + (up > 0 ? up * puff : up) * 1.0;
      points.push(
        Math.sin(arch) * out,
        Math.cos(arch) * out - 3.2,
        along * DEPTH * (1 - 0.28 * (side * 2) ** 2),
      );
    }
  }
  const ring = profile.length;
  for (let i = 0; i < STEPS; i++) {
    for (let j = 0; j < ring; j++) {
      const a = i * ring + j;
      const b = i * ring + ((j + 1) % ring);
      faces.push(a, b, a + ring, b, b + ring, a + ring);
    }
  }
  const shape = new THREE.BufferGeometry();
  shape.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
  // Every other cell is a little darker.
  const shades = [];
  for (let i = 0; i <= STEPS; i++) {
    const shade = Math.floor(i / 4) % 2 ? 0.34 : 1;
    for (let j = 0; j < ring; j++) shades.push(shade, shade, shade);
  }
  shape.setAttribute("color", new THREE.Float32BufferAttribute(shades, 3));
  shape.setIndex(faces);
  shape.computeVertexNormals();
  return shape;
}

function lineShape() {
  const ends = [];
  for (const side of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const arch = side * (0.1 + i * 0.19);
      for (const along of [0.36, -0.36]) {
        ends.push(side * 0.17, -LINES, 0);
        ends.push(Math.sin(arch) * 3.15, Math.cos(arch) * 3.15 - 3.2, along * DEPTH * 0.9);
      }
    }
  }
  const shape = new THREE.BufferGeometry();
  shape.setAttribute("position", new THREE.Float32BufferAttribute(ends, 3));
  return shape;
}

export class Parachutes {
  constructor(colours) {
    this.group = new THREE.Group();
    const cloth = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.6,
      side: THREE.DoubleSide,
    });
    this.canopies = new THREE.InstancedMesh(canopyShape(), cloth, colours.length);
    this.canopies.castShadow = true;
    this.canopies.frustumCulled = false;
    colours.forEach((colour, i) => this.canopies.setColorAt(i, colour));
    this.group.add(this.canopies);

    const thread = new THREE.LineBasicMaterial({
      color: 0xf2ede4,
      transparent: true,
      opacity: 0.55,
    });
    const lines = lineShape();
    this.lines = colours.map(() => {
      const line = new THREE.LineSegments(lines, thread);
      line.matrixAutoUpdate = false;
      line.frustumCulled = false;
      this.group.add(line);
      return line;
    });
    this.at = new THREE.Matrix4();
  }

  /** `open` goes from 0, still in the bag, to 1. */
  place(i, position, turn, open) {
    const isOut = open > 0.01;
    this.lines[i].visible = isOut;
    const size = isOut
      ? new THREE.Vector3(0.12 + 0.88 * open, 0.35 + 0.65 * open, 0.25 + 0.75 * open)
      : new THREE.Vector3(0, 0, 0);
    this.at.compose(position, turn, size);
    this.canopies.setMatrixAt(i, this.at);
    this.lines[i].matrix.copy(this.at);
    this.lines[i].matrixWorldNeedsUpdate = true;
  }

  done() {
    this.canopies.instanceMatrix.needsUpdate = true;
  }
}

const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);

/** The plane flies along +x. The door is on the side towards +z, and the floor is at height 0. */
export function buildPlane() {
  const plane = new THREE.Group();
  const paint = new THREE.MeshStandardMaterial({
    color: 0xeef0f2,
    roughness: 0.45,
    metalness: 0.15,
  });
  const inside = new THREE.MeshStandardMaterial({ color: 0x4a4f57, roughness: 0.9 });
  const yellow = new THREE.MeshStandardMaterial({ color: 0xffd400, roughness: 0.5 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x15181c, roughness: 0.7 });
  const add = (geometry, material, x, y, z) => {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    plane.add(mesh);
    return mesh;
  };
  const LENGTH = 8;
  const H = 2.15;
  const HALF = 1.05;

  // The cabin: floor, ceiling, far wall, and the near wall in two pieces with the door between.
  add(box(LENGTH, 0.12, HALF * 2), inside, 0, -0.06, 0);
  add(box(LENGTH, 0.12, HALF * 2 + 0.16), paint, 0, H + 0.06, 0);
  add(box(LENGTH, H, 0.1), paint, 0, H / 2, -HALF - 0.05);
  add(box(3.1, H, 0.1), paint, -2.45, H / 2, HALF + 0.05);
  add(box(3.1, H, 0.1), paint, 2.45, H / 2, HALF + 0.05);
  add(box(0.1, H, HALF * 2), inside, 3.6, H / 2, 0);
  add(box(0.1, H, HALF * 2), inside, -3.95, H / 2, 0);
  for (let i = 0; i < 8; i++) {
    add(box(0.07, H, 0.09), inside, -3.5 + i, H / 2, -HALF + 0.04);
    add(box(0.07, 0.09, HALF * 2), inside, -3.5 + i, H - 0.05, 0);
  }
  add(box(6.4, 0.08, 0.42), dark, -0.3, 0.45, -HALF + 0.24);

  const nose = add(
    new THREE.SphereGeometry(1, 24, 16).scale(1.75, 1.12, 1.12),
    paint,
    4.62,
    H / 2,
    0,
  );
  nose.castShadow = false;
  const tail = add(
    new THREE.CylinderGeometry(0.28, 1.12, 5, 20).rotateZ(Math.PI / 2).scale(1, 1, 0.95),
    paint,
    -6.55,
    H / 2 + 0.12,
    0,
  );
  tail.castShadow = false;
  add(box(1.6, 2.3, 0.12), yellow, -8.3, 2.3, 0);
  add(box(1.3, 0.1, 4.6), paint, -8.2, 1.5, 0);
  add(box(2, 0.2, 16), paint, 1.3, H + 0.22, 0);
  add(box(0.5, 0.21, 16.02), yellow, 2.1, H + 0.22, 0);
  const propellers = [-3.6, 3.6].map((z) => {
    add(new THREE.CapsuleGeometry(0.42, 1.5, 6, 14).rotateZ(Math.PI / 2), paint, 2, H - 0.2, z);
    const propeller = new THREE.Group();
    propeller.position.set(3.35, H - 0.2, z);
    for (const turn of [0, Math.PI / 2]) {
      const blade = new THREE.Mesh(box(0.05, 2.2, 0.16), dark);
      blade.rotation.x = turn;
      propeller.add(blade);
    }
    plane.add(propeller);
    return propeller;
  });

  const door = add(box(1.8, H, 0.08), yellow, 0, H / 2, HALF + 0.05);
  const lampOf = (colour, x) => {
    const lamp = add(
      new THREE.SphereGeometry(0.085, 16, 12),
      new THREE.MeshBasicMaterial({ color: colour }),
      x,
      H - 0.25,
      HALF - 0.08,
    );
    return lamp;
  };
  add(box(0.52, 0.28, 0.08), dark, 1.35, H - 0.25, HALF - 0.04);
  const red = lampOf(0xff2a1a, 1.24);
  const green = lampOf(0x1cff6a, 1.47);
  const light = new THREE.PointLight(0xff3322, 2, 9, 1.4);
  light.position.set(0.9, H - 0.4, 0.3);
  plane.add(light);
  const cabin = new THREE.PointLight(0xffe8c8, 1.6, 9, 1.4);
  cabin.position.set(-1.6, H - 0.35, -0.3);
  plane.add(cabin);

  return {
    group: plane,
    /** `open` lifts the door, `go` changes the lamp, from 0 to 1. It fades, because nothing here may flash. */
    set(open, go, time) {
      door.position.y = H / 2 + open * (H - 0.05);
      door.scale.y = 1 - open * 0.97;
      door.position.y = H / 2 + (open * H * 0.97) / 2;
      red.material.color.setRGB(1 - go * 0.85, 0.12 * (1 - go), 0.08);
      green.material.color.setRGB(0.05, 0.16 + go * 0.84, 0.08 + go * 0.32);
      light.color.setRGB(1 - go * 0.9, 0.2 + go * 0.8, 0.14 + go * 0.3);
      for (const propeller of propellers) propeller.rotation.x = time * 37;
    },
  };
}

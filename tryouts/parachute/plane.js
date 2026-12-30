// The jump plane: a small propeller plane with a high wing, the kind that skydivers use. Its body is
// drawn as rings along its length, with a hole for the door. It flies along +x, the door is on the
// side towards +z, and the cabin's floor is at height 0.
import * as THREE from "three";

const YELLOW = 0xffc400;
const DOOR = { from: -0.9, to: 0.9, top: 2 };

/** Where along the body, how wide and high it is there, and how high its middle lies. */
const BODY = [
  [-9.6, 0.1, 0.22, 1.95],
  [-9.2, 0.2, 0.36, 1.9],
  [-7.6, 0.45, 0.62, 1.68],
  [-5.8, 0.76, 0.88, 1.4],
  [-4.4, 0.99, 1.06, 1.18],
  [-3.6, 1.08, 1.13, 1.08],
  [-0.9, 1.1, 1.14, 1.06],
  [0.9, 1.1, 1.14, 1.06],
  [3.4, 1.1, 1.14, 1.06],
  [4.2, 1.07, 1.1, 1.03],
  [4.8, 0.99, 0.96, 0.93],
  [5.5, 0.84, 0.74, 0.76],
  [6.3, 0.62, 0.54, 0.64],
  [6.9, 0.36, 0.33, 0.58],
  [7.2, 0.08, 0.08, 0.56],
];
const ROUND = 72;

/** A point on a ring. Between a circle and a square, as the cabin of such a plane is. */
function onRing([x, wide, high, middle], turn) {
  const [c, s] = [Math.cos(turn), Math.sin(turn)];
  const square = 2 / 3.1;
  const soft = (n) => Math.sign(n) * Math.abs(n) ** square;
  return [x, middle + soft(s) * high, soft(c) * wide];
}

/** More rings between the given ones, so that the body curves instead of bending. */
function rings() {
  const curve = new THREE.CatmullRomCurve3(BODY.map(([x, w, h]) => new THREE.Vector3(x, w, h)));
  const middle = new THREE.CatmullRomCurve3(BODY.map(([x, , , m]) => new THREE.Vector3(x, m, 0)));
  const all = [];
  for (let i = 0; i < BODY.length - 1; i++) {
    const isCabin = BODY[i][0] >= -3.6 && BODY[i + 1][0] <= 3.4;
    const steps = isCabin ? 1 : 5;
    for (let k = 0; k < steps; k++) {
      if (k === 0) {
        all.push(BODY[i]);
        continue;
      }
      const at = (i + k / steps) / (BODY.length - 1);
      const p = curve.getPoint(at);
      all.push([p.x, Math.max(0.02, p.y), Math.max(0.02, p.z), middle.getPoint(at).y]);
    }
  }
  return [...all, BODY.at(-1)];
}

/** The skin. `inset` makes it smaller, for the inside of the cabin. */
function skin(inset, from = -Infinity, to = Infinity) {
  const used = rings().filter(([x]) => x >= from && x <= to);
  const points = [];
  const uv = [];
  const faces = [];
  used.forEach((ring, i) => {
    const [x, wide, high, middle] = ring;
    for (let j = 0; j <= ROUND; j++) {
      points.push(...onRing([x, wide - inset, high - inset, middle], (j / ROUND) * Math.PI * 2));
      uv.push((x + 9.6) / 16.8, j / ROUND);
    }
    if (i === 0) return;
    const before = used[i - 1][0];
    for (let j = 0; j < ROUND; j++) {
      const a = (i - 1) * (ROUND + 1) + j;
      const b = i * (ROUND + 1) + j;
      const [, y, z] = onRing(ring, ((j + 0.5) / ROUND) * Math.PI * 2);
      const isDoor = before >= DOOR.from && x <= DOOR.to && z > 0.4 && y > 0.02 && y < DOOR.top;
      if (!isDoor) faces.push(a, b, a + 1, b, b + 1, a + 1);
    }
  });
  const shape = new THREE.BufferGeometry();
  shape.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
  shape.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  shape.setIndex(faces);
  shape.computeVertexNormals();
  return shape;
}

/** The place on the picture for a place along the body. */
const X = (x) => ((x + 9.6) / 16.8) * 2048;
/** The place on the picture for an angle around the body, in quarter turns from the door's side. */
const Y = (quarters) => 1024 - (((quarters + 4) % 4) / 4) * 1024;

/** The paint, drawn flat: along the plane from left to right, and once around it from bottom to top. */
function painted(isInside) {
  const canvas = document.createElement("canvas");
  canvas.width = 2048;
  canvas.height = 1024;
  const draw = canvas.getContext("2d");
  const lit = document.createElement("canvas");
  lit.width = 2048;
  lit.height = 1024;
  const light = lit.getContext("2d");
  light.fillStyle = "#000";
  light.fillRect(0, 0, 2048, 1024);
  draw.fillStyle = isInside ? "#5f656d" : "#f3f3f0";
  draw.fillRect(0, 0, 2048, 1024);

  if (isInside) {
    draw.fillStyle = "#4b5058";
    for (let x = -4; x < 4; x += 0.5) draw.fillRect(X(x), 0, 3, 1024);
    for (let y = 0; y < 1024; y += 64) draw.fillRect(0, y, 2048, 2);
  } else {
    // A yellow belly line that lifts into the tail, with a thin black one above it, on both sides.
    for (const side of [1, -1]) {
      const at = (q) => Y(side === 1 ? q : 2 - q);
      const stripe = (colour, low, high) => {
        draw.fillStyle = colour;
        draw.beginPath();
        draw.moveTo(X(7.2), at(low));
        draw.lineTo(X(-3.5), at(low));
        draw.lineTo(X(-9.6), at(low + 0.5));
        draw.lineTo(X(-9.6), at(high + 0.75));
        draw.lineTo(X(-3.5), at(high));
        draw.lineTo(X(7.2), at(high));
        draw.fill();
      };
      stripe("#ffc400", -0.42, -0.14);
      stripe("#17191d", -0.12, -0.085);
    }
    // Seams between the plates.
    draw.fillStyle = "rgb(20 24 30 / 14%)";
    for (let x = -9; x < 7; x += 1.1) draw.fillRect(X(x), 0, 2, 1024);
    for (const q of [0.55, 1.45, 2.6, 3.4]) draw.fillRect(0, Y(q), 2048, 2);
  }

  const pane = (x, q, w, h, round) => {
    const left = X(x) - w / 2;
    const top = Y(q) - h / 2;
    draw.fillStyle = isInside ? "#d9dcdf" : "#c9ccd0";
    draw.beginPath();
    draw.roundRect(left - 6, top - 6, w + 12, h + 12, round + 5);
    draw.fill();
    draw.fillStyle = "#141a24";
    light.fillStyle = isInside ? "#ff9a5c" : "#7a4a22";
    for (const to of [draw, light]) {
      to.beginPath();
      to.roundRect(left, top, w, h, round);
      to.fill();
    }
  };
  for (const x of [-3, -2, 2, 2.95]) for (const q of [0.24, 1.76]) pane(x, q, 58, 66, 22);
  for (const x of [-1, 0, 1]) pane(x, 1.76, 58, 66, 22);
  if (!isInside) {
    // The cockpit: a window on each side and two in front.
    draw.fillStyle = "#121822";
    for (const side of [1, -1]) {
      const at = (q) => Y(side === 1 ? q : 2 - q);
      for (const corners of [
        [
          [3.75, 0.12],
          [4.75, 0.14],
          [4.45, 0.5],
          [3.75, 0.52],
        ],
        [
          [4.85, 0.18],
          [5.5, 0.42],
          [5.3, 0.94],
          [4.5, 0.94],
          [4.55, 0.54],
        ],
      ]) {
        draw.beginPath();
        corners.forEach(([x, q]) => draw.lineTo(X(x), at(q)));
        draw.closePath();
        draw.fill();
      }
    }
  }
  return [canvas, lit].map((picture) => {
    const texture = new THREE.CanvasTexture(picture);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 8;
    return texture;
  });
}

/** A wing or a tail plane: the section of a wing at the root, and a smaller one at the tip. */
function wing({ span, root, tip, thick, sweep = 0, rise = 0 }) {
  const section = [
    [0.5, 0],
    [0.44, 0.45],
    [0.3, 0.85],
    [0.1, 1],
    [-0.15, 0.8],
    [-0.5, 0.05],
    [-0.15, -0.25],
    [0.25, -0.38],
    [0.44, -0.28],
  ];
  const cuts = [0, 0.5, 0.93, 0.985, 1];
  const points = [];
  const faces = [];
  cuts.forEach((s, i) => {
    const chord = root + (tip - root) * s;
    // The last pieces round the tip off.
    const slim = i < 3 ? 1 : i === 3 ? 0.72 : 0.12;
    for (const [along, up] of section) {
      points.push(
        along * chord * (0.7 + 0.3 * slim) - sweep * s,
        up * thick * chord * slim + rise * s,
        span * s,
      );
    }
  });
  const n = section.length;
  for (let i = 0; i < cuts.length - 1; i++) {
    for (let j = 0; j < n; j++) {
      const [a, b] = [i * n + j, i * n + ((j + 1) % n)];
      faces.push(a, a + n, b, b, a + n, b + n);
    }
  }
  const shape = new THREE.BufferGeometry();
  shape.setAttribute("position", new THREE.Float32BufferAttribute(points, 3));
  shape.setIndex(faces);
  shape.computeVertexNormals();
  return shape;
}

/** A smooth body of rings around the x axis: [where, how thick] from back to front. */
const turnedAlong = (outline) =>
  new THREE.LatheGeometry(
    new THREE.SplineCurve(outline.map(([x, r]) => new THREE.Vector2(r, x))).getPoints(28),
    24,
  ).rotateZ(-Math.PI / 2);

function between(from, to, thick) {
  const [a, b] = [new THREE.Vector3(...from), new THREE.Vector3(...to)];
  const shape = new THREE.CylinderGeometry(thick, thick, a.distanceTo(b), 10).scale(2.2, 1, 1);
  const turn = new THREE.Quaternion().setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    b.clone().sub(a).normalize(),
  );
  return shape.applyQuaternion(turn).translate(...a.add(b).multiplyScalar(0.5).toArray());
}

const look = (color, roughness, metalness = 0) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness, side: THREE.DoubleSide });

export function buildPlane() {
  const plane = new THREE.Group();
  const white = look(0xf3f3f0, 0.32, 0.1);
  const yellow = look(YELLOW, 0.34, 0.05);
  const dark = look(0x17191d, 0.6);
  const metal = look(0xaab0b8, 0.3, 0.85);
  const add = (shape, material, at = [0, 0, 0]) => {
    const mesh = new THREE.Mesh(shape, material);
    mesh.position.set(...at);
    plane.add(mesh);
    return mesh;
  };

  const [paint] = painted(false);
  add(skin(0), new THREE.MeshStandardMaterial({ map: paint, roughness: 0.3, metalness: 0.12 }));
  const [lining, daylight] = painted(true);
  add(
    skin(0.07, -4.4, 4.2),
    new THREE.MeshStandardMaterial({
      map: lining,
      emissive: 0xffffff,
      emissiveMap: daylight,
      emissiveIntensity: 0.9,
      envMapIntensity: 0.35,
      roughness: 0.95,
      side: THREE.BackSide,
    }),
  );
  cabin(add, { dark, metal, yellow });

  // The wing lies on top of the cabin, held by a strut on each side.
  for (const side of [1, -1]) {
    const mirrored = (shape) => shape.scale(1, 1, side);
    const flat = { span: 9.4, root: 2, tip: 1.35, thick: 0.13, rise: 0.32 };
    add(mirrored(wing(flat)), white, [1.2, 2.22, 0]);
    add(mirrored(wing({ ...flat, span: 1.1, root: 1.37, tip: 1.2, rise: 0.04 })), yellow, [
      1.19,
      2.51,
      side * 8.35,
    ]);
    add(between([1.3, 0.25, side * 1.02], [1.3, 2.3, side * 4.1], 0.045), white);
    add(
      mirrored(wing({ span: 3.1, root: 1.25, tip: 0.8, thick: 0.1, sweep: 0.15 })),
      white,
      [-8.7, 2.35, 0],
    );
    // Wheels on short legs.
    add(between([0.9, 0.15, side * 0.8], [0.9, -0.62, side * 1.45], 0.05), metal);
    add(new THREE.TorusGeometry(0.24, 0.12, 10, 22), dark, [0.9, -0.72, side * 1.55]);
  }
  add(between([5.5, 0.2, 0], [5.6, -0.7, 0], 0.045), metal);
  add(new THREE.TorusGeometry(0.17, 0.085, 10, 20), dark, [5.62, -0.8, 0]);
  const fin = wing({ span: 2.7, root: 2.1, tip: 1, thick: 0.08, sweep: 0.95 }).rotateX(
    -Math.PI / 2,
  );
  add(fin, yellow, [-8.3, 2, 0]);

  const propellers = [-2.9, 2.9].map((z) => engine(add, z, { white, yellow, dark, metal }));
  const door = add(
    new THREE.BoxGeometry(1.8, 1.96, 0.05).translate(0, -0.98, 0),
    new THREE.MeshStandardMaterial({ color: YELLOW, roughness: 0.4 }),
    [0, DOOR.top, 1.13],
  );
  for (const x of [DOOR.from - 0.03, DOOR.to + 0.03])
    add(new THREE.BoxGeometry(0.07, 2.06, 0.14), metal, [x, 1.02, 1.07]);
  add(new THREE.BoxGeometry(1.94, 0.07, 0.14), metal, [0, DOOR.top + 0.02, 1.07]);
  add(new THREE.BoxGeometry(1.94, 0.07, 0.3), metal, [0, -0.02, 1.08]);
  const lamps = signal(add, plane, dark);

  return {
    group: plane,
    /** `open` lifts the door, `go` changes the lamp, from 0 to 1. It fades, because nothing here may flash. */
    set(open, go, time) {
      // It rolls up under the roof.
      door.scale.y = 1 - open * 0.98;
      lamps(go);
      for (const propeller of propellers) propeller.rotation.x = time * 37;
    },
  };
}

/** Floor, ribs, a bench, a rail to hold on to, and a net at the back. */
function cabin(add, { dark, metal, yellow }) {
  const box = (w, h, d, material, at) => add(new THREE.BoxGeometry(w, h, d), material, at);
  const floor = new THREE.MeshStandardMaterial({
    color: 0x3b4047,
    roughness: 0.75,
    metalness: 0.3,
  });
  box(8, 0.04, 1.16, floor, [-0.1, 0, 0]);
  for (let x = -3.6; x < 3.6; x += 0.6) box(0.02, 0.008, 1.16, metal, [x, 0.024, 0]);
  for (let x = -3.5; x <= 3.6; x += 1) {
    const ring = [x, 1, 1.04, 1.06];
    const points = Array.from({ length: 41 }, (_, i) => {
      // From the floor on the far side, over the roof, and down to the top of the door.
      const from = Math.abs(x) < DOOR.to ? 0.3 : -0.15;
      return new THREE.Vector3(
        ...onRing(ring, (from + (i / 40) * (1.05 - from / Math.PI)) * Math.PI),
      );
    });
    add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 50, 0.028, 6), metal);
  }
  box(5.6, 0.07, 0.4, dark, [-0.6, 0.46, -0.74]);
  for (let x = -3.2; x < 2.2; x += 0.9) box(0.05, 0.4, 0.1, metal, [x, 0.24, -0.66]);
  add(
    new THREE.CylinderGeometry(0.02, 0.02, 6.4, 8).rotateZ(Math.PI / 2),
    yellow,
    [-0.3, 1.94, -0.3],
  );
  for (let i = -4; i <= 4; i++) {
    add(between([-3.95, 0.05, i * 0.2], [-3.95, 2, i * 0.2], 0.006), yellow);
    add(between([-3.95, 1 + i * 0.22, -0.95], [-3.95, 1 + i * 0.22, 0.95], 0.006), yellow);
  }
  box(
    0.06,
    2,
    1.9,
    new THREE.MeshStandardMaterial({ color: 0x23272d, roughness: 0.9 }),
    [3.6, 1, 0],
  );
}

/** An engine under the wing. Its propeller is a blurred disc with a hint of blades. */
function engine(add, z, { white, yellow, dark, metal }) {
  const house = turnedAlong([
    [-1.7, 0.02],
    [-1.2, 0.2],
    [-0.2, 0.36],
    [0.9, 0.36],
    [1.35, 0.27],
    [1.42, 0.2],
  ]);
  add(house, white, [1.75, 2.08, z]);
  add(new THREE.TorusGeometry(0.27, 0.035, 8, 26).rotateY(Math.PI / 2), yellow, [3.08, 2.08, z]);
  add(between([2.6, 1.86, z - 0.3], [2.2, 1.78, z - 0.42], 0.05), metal);
  const propeller = new THREE.Group();
  propeller.position.set(3.24, 2.08, z);
  const spinner = turnedAlong([
    [-0.08, 0.17],
    [0.1, 0.15],
    [0.3, 0.02],
  ]);
  propeller.add(new THREE.Mesh(spinner, yellow));
  const disc = new THREE.Mesh(
    new THREE.CircleGeometry(1.22, 48).rotateY(Math.PI / 2),
    new THREE.MeshBasicMaterial({
      color: 0x1b1e24,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  propeller.add(disc);
  for (let i = 0; i < 3; i++) {
    const blade = new THREE.Mesh(
      new THREE.BoxGeometry(0.03, 1.12, 0.12).translate(0, 0.62, 0),
      dark,
    );
    blade.rotation.x = (i / 3) * Math.PI * 2;
    propeller.add(blade);
  }
  add(new THREE.BufferGeometry(), dark).add(propeller);
  return propeller;
}

/** The red and the green lamp by the door, and the light they throw into the cabin. */
function signal(add, plane, dark) {
  add(new THREE.BoxGeometry(0.52, 0.26, 0.08), dark, [-1.3, 1.62, 0.94]);
  const lamp = (x) =>
    add(new THREE.SphereGeometry(0.08, 18, 12), new THREE.MeshBasicMaterial(), [x, 1.62, 0.88]);
  const [red, green] = [lamp(-1.41), lamp(-1.18)];
  const light = new THREE.PointLight(0xff3322, 2.4, 9, 1.4);
  light.position.set(-1.1, 1.5, 0.4);
  const inside = new THREE.PointLight(0xffe8c8, 1.1, 9, 1.4);
  inside.position.set(-1.6, 1.75, 0);
  plane.add(light, inside);
  return (go) => {
    red.material.color.setRGB(1.5 * (1 - go) + 0.1, 0.06, 0.04);
    green.material.color.setRGB(0.04 + go * 0.1, 0.1 + go * 1.2, 0.05 + go * 0.3);
    light.color.setRGB(1 - go * 0.9, 0.2 + go * 0.8, 0.14 + go * 0.3);
  };
}

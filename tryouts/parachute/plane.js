// The jump plane: a wide propeller plane with a high wing and a ramp at the back that opens in the
// air. Its body is drawn as rings along its length, with a hole over the ramp. It flies along +x, and
// the cabin's floor is at height 0.
import * as THREE from "three";
import { CABIN } from "./jump.js";

const YELLOW = 0xffc400;
/** The hole at the back: from where to where, how wide the ramp is to
 * each side, and how much of the ring is open, in radians to each side of the lowest point. */
const HOLE = { from: -10.8, to: CABIN.hinge, wide: 1.6, round: 1.66 };

/** Where along the body, how wide and high it is there, and how high its middle lies. */
const BODY = [
  [-16.4, 0.12, 0.3, 3.75],
  [-15.6, 0.3, 0.45, 3.65],
  [-13.6, 0.85, 0.8, 3.25],
  [-12, 1.35, 1.02, 2.92],
  [-10.8, 1.65, 1.16, 2.72],
  [-9.3, 1.88, 1.42, 2.42],
  [-7.8, 1.99, 1.66, 2.1],
  [-6.2, 2.05, 1.93, 1.8],
  [-3, 2.05, 1.93, 1.8],
  [2, 2.05, 1.93, 1.8],
  [5.4, 2.05, 1.93, 1.8],
  [6.8, 1.98, 1.84, 1.71],
  [8.2, 1.7, 1.5, 1.42],
  [9.4, 1.2, 1.02, 1.1],
  [10.2, 0.6, 0.55, 0.98],
  [10.6, 0.1, 0.1, 0.95],
];
const [TAIL, LONG] = [BODY[0][0], BODY.at(-1)[0] - BODY[0][0]];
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
    const isCabin = BODY[i][0] >= CABIN.hinge && BODY[i + 1][0] <= 5.4;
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
      uv.push((x - TAIL) / LONG, j / ROUND);
    }
    if (i === 0) return;
    const before = used[i - 1][0];
    for (let j = 0; j < ROUND; j++) {
      const a = (i - 1) * (ROUND + 1) + j;
      const b = i * (ROUND + 1) + j;
      // The same part of every ring, so that the edges are straight.
      const fromBelow = Math.abs(((j + 0.5) / ROUND) * Math.PI * 2 - Math.PI * 1.5);
      const isHole = before >= HOLE.from - 0.01 && x <= HOLE.to + 0.01 && fromBelow < HOLE.round;
      if (!isHole) faces.push(a, b, a + 1, b, b + 1, a + 1);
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
const X = (x) => ((x - TAIL) / LONG) * 2048;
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
    for (let x = -12; x < 6; x += 0.5) draw.fillRect(X(x), 0, 3, 1024);
    for (let y = 0; y < 1024; y += 64) draw.fillRect(0, y, 2048, 2);
  } else {
    // A yellow belly line that lifts into the tail, with a thin black one above it, on both sides.
    for (const side of [1, -1]) {
      const at = (q) => Y(side === 1 ? q : 2 - q);
      const stripe = (colour, low, high) => {
        draw.fillStyle = colour;
        draw.beginPath();
        draw.moveTo(X(10.6), at(low));
        draw.lineTo(X(-6), at(low));
        draw.lineTo(X(-16.4), at(low + 0.5));
        draw.lineTo(X(-16.4), at(high + 0.75));
        draw.lineTo(X(-6), at(high));
        draw.lineTo(X(10.6), at(high));
        draw.fill();
      };
      stripe("#ffc400", -0.42, -0.14);
      stripe("#17191d", -0.12, -0.085);
    }
    // Seams between the plates.
    draw.fillStyle = "rgb(20 24 30 / 14%)";
    for (let x = -15; x < 10; x += 1.3) draw.fillRect(X(x), 0, 2, 1024);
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
  for (const x of [-5, -3.2, -1.4, 0.4, 2.2, 4]) for (const q of [0.2, 1.8]) pane(x, q, 40, 50, 18);
  if (!isInside) {
    // The cockpit: a window on each side and two in front.
    draw.fillStyle = "#121822";
    for (const side of [1, -1]) {
      const at = (q) => Y(side === 1 ? q : 2 - q);
      for (const corners of [
        [
          [7, 0.16],
          [8.1, 0.2],
          [7.9, 0.52],
          [7, 0.55],
        ],
        [
          [8.2, 0.22],
          [9, 0.45],
          [8.8, 0.94],
          [8, 0.94],
          [8, 0.56],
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
    skin(0.08, -16.4, 6.8),
    new THREE.MeshStandardMaterial({
      map: lining,
      emissive: 0xffffff,
      emissiveMap: daylight,
      emissiveIntensity: 0.9,
      roughness: 0.9,
      side: THREE.BackSide,
    }),
  );
  cabin(add, { dark, metal, yellow });

  // The wing lies on top of the cabin.
  for (const side of [1, -1]) {
    const mirrored = (shape) => shape.scale(1, 1, side);
    const flat = { span: 15.5, root: 3.2, tip: 1.9, thick: 0.14, rise: 0.35 };
    add(mirrored(wing(flat)), white, [1.6, 3.95, 0]);
    add(mirrored(wing({ ...flat, span: 1.7, root: 1.95, tip: 1.65, rise: 0.05 })), yellow, [
      1.58,
      4.28,
      side * 13.85,
    ]);
    add(
      mirrored(wing({ span: 5.4, root: 2.1, tip: 1.2, thick: 0.1, sweep: 0.3 })),
      white,
      [-15, 3.95, 0],
    );
    // Two pairs of wheels on each side, half inside a rounded house.
    add(new THREE.SphereGeometry(1, 24, 14).scale(2.3, 0.55, 0.32), white, [
      -0.6,
      0.15,
      side * 2.36,
    ]);
    for (const x of [-1.4, 0.2])
      add(new THREE.TorusGeometry(0.36, 0.19, 10, 22), dark, [x, -0.45, side * 2.4]);
  }
  add(new THREE.TorusGeometry(0.26, 0.14, 10, 20), dark, [8.1, -0.45, 0]);
  const fin = wing({ span: 4.6, root: 3.4, tip: 1.7, thick: 0.08, sweep: 1.5 }).rotateX(
    -Math.PI / 2,
  );
  add(fin, yellow, [-14.2, 3.7, 0]);
  const propellers = [-8.2, -4.4, 4.4, 8.2].map((z) => engine(add, z, { white, yellow, dark }));

  // The ramp is the plane's own belly, and turns around its front edge.
  const ramp = new THREE.Group();
  ramp.position.set(CABIN.hinge, 0, 0);
  const long = CABIN.hinge - HOLE.from + 0.1;
  const plate = new THREE.MeshStandardMaterial({ color: 0x43484f, roughness: 0.7, metalness: 0.3 });
  const part = (w, h, d, material, at) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.position.set(...at);
    ramp.add(mesh);
  };
  part(long, 0.1, HOLE.wide * 2 - 0.05, plate, [-long / 2, -0.05, 0]);
  for (let x = -0.3; x > -long; x -= 0.32) part(0.05, 0.02, 2.5, metal, [x, 0.01, 0]);
  for (const z of [-1, 1]) part(long, 0.14, 0.07, yellow, [-long / 2, 0.06, z * 1.42]);
  plane.add(ramp);
  const lamps = signal(add, plane, dark);
  const beams = daylightIn(plane);

  return {
    group: plane,
    /** `open` lowers the ramp, `go` changes the lamp, from 0 to 1. It fades, because nothing here may flash. */
    set(open, go, time) {
      ramp.rotation.z = -0.4 + open * (0.4 + Math.atan(CABIN.slope));
      lamps(go);
      beams(open);
      for (const propeller of propellers) propeller.rotation.x = time * 37;
    },
  };
}

/** The evening that comes in when the ramp goes down: warm light, and dust that shows its way. */
function daylightIn(plane) {
  const sun = new THREE.SpotLight(0xffa65c, 0, 34, 0.62, 0.7, 0.9);
  sun.position.set(-15, 2.6, 0.6);
  sun.target.position.set(0, 1.1, 0);
  const soft = new THREE.PointLight(0xff9a62, 0, 16, 1.2);
  soft.position.set(-7.4, 2.2, 0);
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 64;
  const draw = canvas.getContext("2d");
  const fade = draw.createLinearGradient(0, 0, 256, 0);
  fade.addColorStop(0, "rgb(255 180 110 / 55%)");
  fade.addColorStop(1, "rgb(255 180 110 / 0%)");
  draw.fillStyle = fade;
  draw.fillRect(0, 0, 256, 64);
  draw.globalCompositeOperation = "destination-in";
  const edge = draw.createLinearGradient(0, 0, 0, 64);
  edge.addColorStop(0, "transparent");
  edge.addColorStop(0.5, "#000");
  edge.addColorStop(1, "transparent");
  draw.fillStyle = edge;
  draw.fillRect(0, 0, 256, 64);
  const dust = new THREE.MeshBasicMaterial({
    map: new THREE.CanvasTexture(canvas),
    transparent: true,
    opacity: 0,
    depthWrite: false,
    fog: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  for (const [y, z, tilt] of [
    [2.5, -0.9, -0.16],
    [2.1, 0.1, -0.12],
    [2.6, 0.8, -0.2],
    [1.5, 0.5, -0.07],
  ]) {
    const beam = new THREE.Mesh(new THREE.PlaneGeometry(10, 1.3), dust);
    beam.position.set(-1.8, y, z);
    beam.rotation.z = tilt;
    plane.add(beam);
  }
  plane.add(sun, sun.target, soft);
  return (open) => {
    sun.intensity = 26 * open;
    soft.intensity = 3.5 * open;
    dust.opacity = 0.2 * open;
  };
}

/** Floor, ribs, seats along the walls, cables to hold on to, and nets. */
function cabin(add, { dark, metal, yellow }) {
  const box = (w, h, d, material, at) => add(new THREE.BoxGeometry(w, h, d), material, at);
  const floor = new THREE.MeshStandardMaterial({
    color: 0x3b4047,
    roughness: 0.85,
    metalness: 0.1,
  });
  box(12.2, 0.04, 3.1, floor, [-0.1, -0.02, 0]);
  for (const z of [-1.25, -0.35, 0.35, 1.25]) box(12, 0.02, 0.05, metal, [-0.1, 0.008, z]);
  for (let x = -5.9; x < 5.8; x += 0.55) box(0.05, 0.012, 2.9, dark, [x, 0.004, 0]);
  for (let x = -5.9; x <= 5.6; x += 1.15) {
    const ring = [x, 1.95, 1.82, 1.8];
    const points = Array.from(
      { length: 41 },
      (_, i) => new THREE.Vector3(...onRing(ring, (-0.17 + (i / 40) * 1.34) * Math.PI)),
    );
    add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 50, 0.045, 6), dark);
  }
  const web = new THREE.MeshStandardMaterial({ color: 0x9d3b26, roughness: 0.95 });
  const straps = [];
  for (const side of [-1, 1]) {
    // Folded seats of red webbing, as in every plane of this kind.
    box(10.4, 0.05, 0.36, web, [0.1, 0.5, side * 1.62]);
    box(10.4, 0.5, 0.03, web, [0.1, 1.05, side * 1.83]);
    box(10.4, 0.04, 0.04, metal, [0.1, 0.5, side * 1.43]);
    for (let x = -5; x < 5.2; x += 0.8)
      straps.push(between([x, 0, side * 1.45], [x, 0.5, side * 1.45], 0.012));
    for (let x = -5; x < 5.2; x += 0.4)
      straps.push(between([x, 0.8, side * 1.81], [x, 1.32, side * 1.81], 0.008));
    // The cable over their heads.
    straps.push(between([-6, 2.16, side * 1.02], [5.4, 2.16, side * 1.02], 0.008));
    const tube = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 0.24, 0.13) });
    for (let x = -4.6; x < 5; x += 2.3) box(0.7, 0.03, 0.05, tube, [x, 3.02, side * 1.2]);
  }
  for (const strap of straps) add(strap, yellow);
  box(0.1, 3.4, 3.8, dark, [5.6, 1.7, 0]);
  for (let i = -5; i <= 5; i++) {
    add(between([5.5, 0.05, i * 0.3], [5.5, 3.2, i * 0.3], 0.008), yellow);
    add(between([5.5, 1.6 + i * 0.3, -1.6], [5.5, 1.6 + i * 0.3, 1.6], 0.008), yellow);
  }
}

/** An engine under the wing. Its propeller is a blurred disc with a hint of blades. */
function engine(add, z, { white, yellow, dark }) {
  const house = turnedAlong([
    [-1.7, 0.02],
    [-1.2, 0.2],
    [-0.2, 0.36],
    [0.9, 0.36],
    [1.35, 0.27],
    [1.42, 0.2],
  ]);
  add(house.scale(1.35, 1.35, 1.35), white, [2.3, 3.45, z]);
  add(new THREE.TorusGeometry(0.27, 0.035, 8, 26).rotateY(Math.PI / 2), yellow, [4.1, 3.45, z]);
  const propeller = new THREE.Group();
  propeller.position.set(4.32, 3.45, z);
  propeller.scale.setScalar(1.35);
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

/** The red and the green lamp by the ramp, and the light they throw into the cabin. */
function signal(add, plane, dark) {
  const pairs = [-1, 1].map((side) => {
    add(new THREE.BoxGeometry(0.1, 0.3, 0.6), dark, [-6, 2.72, side * 1.2]);
    return [-0.14, 0.14].map((z) =>
      add(new THREE.SphereGeometry(0.1, 18, 12), new THREE.MeshBasicMaterial(), [
        -5.95,
        2.72,
        side * 1.2 + z,
      ]),
    );
  });
  // Over their heads, so that light falls on helmets and shoulders and leaves the rest dark.
  const lights = [-3.6, 1.2].map((x) => {
    const light = new THREE.PointLight(0xff3322, 4.2, 9, 1.4);
    light.position.set(x, 2.3, 0);
    return light;
  });
  const faces = new THREE.PointLight(0xffd9b8, 3.2, 7, 1.6);
  faces.position.set(-6.6, 2.3, 0);
  plane.add(...lights, faces);
  return (go) => {
    for (const [red, green] of pairs) {
      red.material.color.setRGB(2.4 * (1 - go) + 0.1, 0.06, 0.04);
      green.material.color.setRGB(0.04 + go * 0.1, 0.1 + go * 2.2, 0.05 + go * 0.5);
    }
    for (const light of lights) light.color.setRGB(1 - go * 0.9, 0.2 + go * 0.8, 0.14 + go * 0.3);
  };
}

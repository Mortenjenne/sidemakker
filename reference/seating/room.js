// All measurements are centimetres. A table's footprint includes room for its two chairs.
export const FOOTPRINT = { width: 120, depth: 105 };
const GRID = 5,
  TOUCH = 0.01;

const axes = ({ angle }) => {
  const a = (angle * Math.PI) / 180;
  return [
    [Math.cos(a), Math.sin(a)],
    [-Math.sin(a), Math.cos(a)],
  ];
};

export function corners(t) {
  const [u, v] = axes(t),
    w = FOOTPRINT.width / 2,
    d = FOOTPRINT.depth / 2;
  return [
    [-w, -d],
    [w, -d],
    [w, d],
    [-w, d],
  ].map(([x, z]) => [t.x + x * u[0] + z * v[0], t.z + x * u[1] + z * v[1]]);
}

export function overlaps(a, b) {
  if (Math.hypot(a.x - b.x, a.z - b.z) >= Math.hypot(FOOTPRINT.width, FOOTPRINT.depth))
    return false;
  const ca = corners(a),
    cb = corners(b);
  return [...axes(a), ...axes(b)].every(([x, z]) => {
    const pa = ca.map((p) => p[0] * x + p[1] * z),
      pb = cb.map((p) => p[0] * x + p[1] * z);
    return Math.max(...pa) > Math.min(...pb) + TOUCH && Math.max(...pb) > Math.min(...pa) + TOUCH;
  });
}

export const insideRoom = (t, room) =>
  corners(t).every(
    ([x, z]) => x >= -TOUCH && z >= -TOUCH && x <= room.width + TOUCH && z <= room.depth + TOUCH,
  );

export const isFree = (t, others, room) =>
  insideRoom(t, room) && !others.some((o) => overlaps(t, o));

// Steps outwards from a point, nearest first: fine close by, coarser further away.
const steps = (() => {
  const list = [];
  const add = (reach, size, from) => {
    for (let x = -reach; x <= reach; x += size)
      for (let z = -reach; z <= reach; z += size) {
        const d = Math.hypot(x, z);
        if (d >= from && d <= reach) list.push([x, z, d]);
      }
  };
  add(200, GRID, 0);
  add(1200, 20, 200.01);
  return list.toSorted((a, b) => a[2] - b[2]);
})();

const snap = (n, max) => Math.round(Math.min(Math.max(n, 0), max) / GRID) * GRID;

/** The free spot closest to where the table was dropped, or null if there is none. */
export function nearestFree(t, others, room) {
  const x = snap(t.x, room.width),
    z = snap(t.z, room.depth);
  for (const [dx, dz] of steps) {
    const spot = { ...t, x: x + dx, z: z + dz };
    if (isFree(spot, others, room)) return spot;
  }
  return null;
}

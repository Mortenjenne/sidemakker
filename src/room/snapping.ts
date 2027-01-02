import { FOOTPRINT, sidesOf, type Spot, type Standing } from "./room";

/**
 * Where tables fit together. What is put in line are the table tops, because that is what is seen. A
 * turned table can be flush with either end of another one or stand at its middle, so that horseshoes
 * and groups get straight edges. All of it is worked out as seen from the other table, which then
 * faces upwards.
 */

/** A smaller gap than this closes when a table is dropped. A larger one is there on purpose. */
const TOGETHER = 10;
/** How far out of line a table may be, and still be put in line: against another, and with a gap. */
const OUT_OF_LINE = { together: 20, apart: 10 };
/** The same for the front corners of a slanted table, which are harder to hit. */
const CORNERS = 15;
/** The largest gap to a table that it is put in line with, and to one across the room that it faces. */
const NEIGHBOUR = 100;
const FACING = 500;
/** Tables stand on half centimetres, so slanted ones that fit together can be this far from it. */
const ROUNDED = 0.75;
/** Sums with decimals are never quite exact. */
const EXACT = 0.01;

const SIDES = { width: FOOTPRINT.width / 2, depth: FOOTPRINT.depth / 2 };
const TOP = { middle: -22.5, width: 60, depth: 30 };
/** The middle first, because that is the line to show when tables of the same kind share all three. */
const ALIGNED = [0, -1, 1];

const angleOf = ({ angle = 0 }: Standing) => angle;
const distance = (one: Spot, other: Spot) => Math.hypot(one.x - other.x, one.y - other.y);

/** A spot seen from a table, which is in the middle and faces upwards. */
function seenFrom(table: Standing, { x, y }: Spot): Spot {
  const [along, across] = sidesOf(table);
  const [right, down] = [x - table.x, y - table.y];
  return { x: right * along[0] + down * along[1], y: right * across[0] + down * across[1] };
}

/** And back to the room again. */
function inRoom(table: Standing, { x, y }: Spot): Spot {
  const [along, across] = sidesOf(table);
  return {
    x: table.x + x * along[0] + y * across[0],
    y: table.y + x * along[1] + y * across[1],
  };
}

/** The sides where a table can touch this one, and how it can be in line there. All as seen from it. */
type Side = {
  axis: "x" | "y";
  /** From middle to middle when they touch. */
  touch: number;
  /** Where the middle of the table may be along the side, and the line that the two then share. */
  lines: { at: number; shared: number }[];
};

/** In line by the middles of the two tops, or by either of their ends. */
const linesAlong = (own: number, ownHalf: number, its: number, itsHalf: number) =>
  ALIGNED.map((end) => {
    const shared = own + end * ownHalf;
    return { at: shared - (its + end * itsHalf), shared };
  });

/** None if one is slanted and the other isn't. */
function sidesFor(other: Standing, angle: number): Side[] {
  const between = angle - angleOf(other);
  if (between % 90 !== 0) return [];
  const isAcross = between % 180 !== 0;
  const size = isAcross ? { width: SIDES.depth, depth: SIDES.width } : SIDES;
  const middle = inRoom({ x: 0, y: 0, angle: between }, { x: 0, y: TOP.middle });
  const half = isAcross ? { x: TOP.depth, y: TOP.width } : { x: TOP.width, y: TOP.depth };
  return [
    {
      axis: "x",
      touch: SIDES.width + size.width,
      lines: linesAlong(TOP.middle, TOP.depth, middle.y, half.y),
    },
    {
      axis: "y",
      touch: SIDES.depth + size.depth,
      lines: linesAlong(0, TOP.width, middle.x, half.x),
    },
  ];
}

const crossing = (axis: "x" | "y", far: number, aside: number): Spot =>
  axis === "x" ? { x: far, y: aside } : { x: aside, y: far };

/** Where their front corners meet: the right one of each with the left one of the other. */
const cornerSpots = (other: Standing, angle: number): Spot[] =>
  [-1, 1].map((end) => {
    const corner = inRoom(other, { x: end * SIDES.width, y: -SIDES.depth });
    const its = inRoom({ x: 0, y: 0, angle }, { x: -end * SIDES.width, y: -SIDES.depth });
    return { x: corner.x - its.x, y: corner.y - its.y };
  });

/** Every spot where a table with this angle stands together with the other one. */
export const spotsAround = (other: Standing, angle: number): Spot[] => [
  ...sidesFor(other, angle).flatMap(({ axis, touch, lines }) =>
    [-touch, touch].flatMap((far) => lines.map(({ at }) => inRoom(other, crossing(axis, far, at)))),
  ),
  ...cornerSpots(other, angle),
];

export const isTogether = (at: Standing, other: Standing): boolean =>
  spotsAround(other, angleOf(at)).some((spot) => distance(spot, at) < ROUNDED);

/** The spots where a table would stand right against the other one, if it nearly does already. */
export function spotsAgainst(at: Standing, other: Standing): Spot[] {
  const from = seenFrom(other, at);
  const sides = sidesFor(other, angleOf(at));
  const nearCorner = sides.length === 0 ? CORNERS : TOGETHER;
  const flush = sides.flatMap(({ axis, touch, lines }) => {
    const far = Math.sign(from[axis]) * touch;
    if (Math.abs(from[axis] - far) > TOGETHER) return [];
    const aside = axis === "x" ? from.y : from.x;
    return lines
      .filter((line) => Math.abs(aside - line.at) <= OUT_OF_LINE.together)
      .map((line) => inRoom(other, crossing(axis, far, line.at)));
  });
  return [
    ...flush,
    ...cornerSpots(other, angleOf(at)).filter((spot) => distance(spot, at) <= nearCorner),
  ];
}

/** The ways a table is beside the other one with a gap between, or faces it from across the room. */
function gapsTo(at: Standing, other: Standing) {
  const from = seenFrom(other, at);
  const isFacing = Math.abs(angleOf(at) - angleOf(other)) === 180;
  return sidesFor(other, angleOf(at)).flatMap(({ axis, touch, lines }) => {
    const far = from[axis];
    const gap = Math.abs(far) - touch;
    const most = isFacing && axis === "y" && far < 0 ? FACING : NEIGHBOUR;
    if (gap <= EXACT || gap > most) return [];
    const aside = axis === "x" ? from.y : from.x;
    return lines.map((line) => ({
      gap,
      off: Math.abs(aside - line.at),
      spot: inRoom(other, crossing(axis, far, line.at)),
      line: {
        from: inRoom(other, crossing(axis, far, line.shared)),
        to: inRoom(other, crossing(axis, 0, line.shared)),
      },
    }));
  });
}

/** The spots where a table would be in line with the other one, and keep its distance. */
export const spotsInLine = (at: Standing, other: Standing): Spot[] =>
  gapsTo(at, other)
    .filter(({ gap, off }) => gap > TOGETHER && off <= OUT_OF_LINE.apart)
    .map(({ spot }) => spot);

/** The line that two tables with a gap between them share. Null if they aren't in line. */
export const sharedLine = (at: Standing, other: Standing) =>
  gapsTo(at, other).find(({ off }) => off < ROUNDED)?.line ?? null;

const halvesAround = (exact: number) => {
  const nearest = Math.round(exact * 2);
  if (Math.abs(nearest - exact * 2) < EXACT) return [nearest / 2];
  return [Math.floor(exact * 2) / 2, Math.ceil(exact * 2) / 2];
};

/** The half centimetres around a spot, the nearest first. Only the spot itself if it is on one. */
export function onHalves({ x, y }: Spot): Spot[] {
  return halvesAround(x)
    .flatMap((each) => halvesAround(y).map((other) => ({ x: each, y: other })))
    .toSorted((one, other) => distance({ x, y }, one) - distance({ x, y }, other));
}

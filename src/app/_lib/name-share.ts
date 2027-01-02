import { FOOTPRINT, sidesOf, type Spot, type Standing } from "../../room/room";

/** On a table that faces the board, or away from it, a name can use nearly the whole width. */
const STRAIGHT = 0.9;
/** On the others a name may reach a little past the edge of its half. */
const TURNED = 0.66;
/** The space between two names, as a part of a table's width. */
const GAP = 0.04;
/** Half the height of a name on two lines, in centimetres on a table in true size. */
const HALF_A_NAME = 20;
/** The middle of each half of the table top, from the middle of the table and its chairs. */
const HALVES = [-30, 30];
const TOP = { middle: -22.5, width: 120, depth: 60 };

/**
 * How wide the names at each table may be, as a part of the table's width, so that they never touch
 * the names at the next one. They stay level while the table turns, so a turned one has less space for
 * them. `grow` is how many times larger than life the tables are drawn at most.
 */
export const nameShares = (tables: readonly Standing[], grow: number): number[] =>
  tables.map((table, i) => {
    if (isLevel(table)) return STRAIGHT;
    const others = tables.filter((_, other) => other !== i);
    const limits = HALVES.flatMap((half) => {
      const name = pointOn(table, half, grow);
      return others.flatMap((other) => spaceBeside(name, other, grow));
    });
    return Math.min(TURNED, ...limits);
  });

const isLevel = ({ angle = 0 }: Standing) => angle % 180 === 0;

/** How wide a name can be before it meets those at another table. Nothing if they aren't in its way. */
function spaceBeside(name: Spot, other: Standing, grow: number): number[] {
  const width = FOOTPRINT.width * grow;
  const isInTheWay = (at: Spot, halfAsHigh: number) =>
    Math.abs(at.y - name.y) < (HALF_A_NAME + halfAsHigh) * grow;
  if (isLevel(other)) {
    const top = pointOn(other, 0, grow);
    const toEdge = Math.abs(top.x - name.x) - (TOP.width / 2) * grow;
    return isInTheWay(top, TOP.depth / 2) ? [(2 * toEdge) / width - GAP] : [];
  }
  // Each of the two gets half of what is between them.
  return HALVES.map((half) => pointOn(other, half, grow))
    .filter((at) => isInTheWay(at, HALF_A_NAME))
    .map((at) => Math.abs(at.x - name.x) / width - GAP);
}

/** A point on the middle line of the table top, where it is drawn. */
function pointOn(table: Standing, aside: number, grow: number): Spot {
  const [along, across] = sidesOf(table);
  return {
    x: table.x + grow * (aside * along[0] + TOP.middle * across[0]),
    y: table.y + grow * (aside * along[1] + TOP.middle * across[1]),
  };
}

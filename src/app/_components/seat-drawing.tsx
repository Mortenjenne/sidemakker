import type { CSSProperties, ReactNode, Ref } from "react";
import {
  FOOTPRINT,
  tableKey,
  tableNumber,
  type Room,
  type Standing,
  type Table,
} from "../../room/room";
import { texts } from "../../texts";
import { nameShares } from "../_lib/name-share";
import { readableWidth, smallestTable, tableGrowth } from "../_lib/readable-width";
import { textWidth, widthOnTwoLines } from "../_lib/text-width";

type Name = string | null;
type Seated = Table & { names: readonly [Name, Name] };

type Props = {
  room: Room;
  tables: readonly Seated[];
  /** What a seat is made of, for the teacher, who can do something with it. Counted from 0. */
  seat?: (place: number, name: Name) => ReactNode;
  /** The part that scrolls sideways when the tables stand close. */
  scroller?: Ref<HTMLDivElement>;
  /** What else the teacher sees in the room, and the students don't. */
  children?: ReactNode;
};

const percent = (part: number, whole: number) => `${(part / whole) * 100}%`;

/** The room from above, with the names on the tables. The board is at the top. */
export function SeatDrawing({ room, tables, seat = plainSeat, scroller, children }: Props) {
  const readable = readableWidth(room, tables);
  const grow = tableGrowth(room, tables);
  const shares = nameShares(tables, grow);
  return (
    <div
      className={readable === null ? "drawing-space" : "drawing-space crowded"}
      style={
        {
          "--readable": `${readable ?? 0}rem`,
          "--readable-large": `${readableWidth(room, tables, "computer") ?? 0}rem`,
        } as CSSProperties
      }
    >
      <div className="sideways" ref={scroller}>
        <Walls room={room} grow={grow} smallest={smallestTable(tables, grow)}>
          {tables.map(({ names, ...standing }, i) => (
            <div
              key={tableKey(standing, i + 1)}
              className={tableClass(standing)}
              role="group"
              aria-label={texts.plan.table(tableNumber(standing, i + 1))}
              style={placeIn(room, standing, shares[i])}
            >
              <div className="top">{names.map((name, side) => seat(i * 2 + side, name))}</div>
              <span className="number" aria-hidden>
                {tableNumber(standing, i + 1)}
              </span>
            </div>
          ))}
          {children}
        </Walls>
      </div>
    </div>
  );
}

type WallsProps = {
  room: Room;
  /** How many times larger than life the tables are drawn. */
  grow: number;
  /** How wide a table must be for its names to be readable, in rem. Not when they have their true size. */
  smallest?: number;
  children: ReactNode;
};

/** The room without its tables. */
export function Walls({ room, grow, smallest = 0, children }: WallsProps) {
  const size = {
    aspectRatio: `${room.width} / ${room.depth}`,
    "--life-size": FOOTPRINT.width / room.width,
    "--grow": grow,
    "--readable-table": `${smallest}rem`,
  } as CSSProperties;
  return (
    <div className="drawing">
      <p className="board">{texts.plan.board}</p>
      <div className="walls model" style={size}>
        <div className="windows" />
        <div className="daylight" />
        {children}
      </div>
    </div>
  );
}

/** Where a table is drawn, how it is turned, and how much of its width a name may fill. */
export const placeIn = (room: Room, { x, y, angle }: Standing, share?: number) =>
  ({
    "--x": percent(x, room.width),
    "--y": percent(y, room.depth),
    ...(angle && { "--angle": `${angle}deg`, "--share": share }),
  }) as CSSProperties;

/** "aside" is for those where the names stand over each their half, instead of across the table. */
export const tableClass = ({ angle = 0 }: Standing) =>
  ["desk", angle !== 0 && "turned", angle % 180 !== 0 && "aside"].filter(Boolean).join(" ");

/** A name in a size that fits the table. On a turned one it may take two lines. */
export const NameOnTable = ({ name }: { name: string }) => (
  <b
    style={
      { "--letters": textWidth(name), "--letters-on-two": widthOnTwoLines(name) } as CSSProperties
    }
  >
    {name}
  </b>
);

const plainSeat = (place: number, name: Name) => (
  <span key={place} className={name ? "name" : "name nobody"}>
    {name && <NameOnTable name={name} />}
  </span>
);

import type { CSSProperties, ReactNode, Ref } from "react";
import { FOOTPRINT, type Room, type Spot } from "../../room/room";
import { texts } from "../../texts";
import { readableWidth, tableGrowth } from "../_lib/readable-width";
import { textWidth } from "../_lib/text-width";

type Name = string | null;
type Seated = Spot & { names: readonly [Name, Name] };

type Props = {
  room: Room;
  tables: readonly Seated[];
  /** What a seat is made of, for the teacher, who can do something with it. Counted from 0. */
  seat?: (place: number, name: Name) => ReactNode;
  /** The part that scrolls sideways when the tables stand close. */
  scroller?: Ref<HTMLDivElement>;
};

const percent = (part: number, whole: number) => `${(part / whole) * 100}%`;

/** The room from above, with the names on the tables. The board is at the top. */
export function SeatDrawing({ room, tables, seat = plainSeat, scroller }: Props) {
  const readable = readableWidth(room, tables);
  return (
    <div
      className={readable === null ? "drawing-space" : "drawing-space crowded"}
      style={readable === null ? undefined : ({ "--readable": `${readable}rem` } as CSSProperties)}
    >
      <div className="sideways" ref={scroller}>
        <Walls room={room} grow={tableGrowth(room, tables)}>
          {tables.map(({ names, ...spot }, i) => (
            <div
              key={i}
              className="desk"
              role="group"
              aria-label={texts.plan.table(i + 1)}
              style={placeIn(room, spot)}
            >
              <div className="top">{names.map((name, side) => seat(i * 2 + side, name))}</div>
              <span className="number" aria-hidden>
                {i + 1}
              </span>
            </div>
          ))}
        </Walls>
      </div>
    </div>
  );
}

type WallsProps = {
  room: Room;
  /** How many times larger than life the tables are drawn. */
  grow: number;
  children: ReactNode;
};

/** The room without its tables. */
export function Walls({ room, grow, children }: WallsProps) {
  const size = {
    aspectRatio: `${room.width} / ${room.depth}`,
    "--life-size": FOOTPRINT.width / room.width,
    "--grow": grow,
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

/** Where a table is drawn. */
export const placeIn = (room: Room, { x, y }: Spot) =>
  ({ "--x": percent(x, room.width), "--y": percent(y, room.depth) }) as CSSProperties;

/** A name in a size that fits the table. */
export const NameOnTable = ({ name }: { name: string }) => (
  <b style={{ "--letters": textWidth(name) } as CSSProperties}>{name}</b>
);

const plainSeat = (place: number, name: Name) => (
  <span key={place} className={name ? "name" : "name nobody"}>
    {name && <NameOnTable name={name} />}
  </span>
);

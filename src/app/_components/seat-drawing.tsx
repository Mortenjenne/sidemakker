import type { CSSProperties } from "react";
import { FOOTPRINT, roomToGrow, type Room, type Spot } from "../../room/room";
import { texts } from "../../texts";
import { textWidth } from "../_lib/text-width";

type Seated = Spot & { names: readonly [string | null, string | null] };

const percent = (part: number, whole: number) => `${(part / whole) * 100}%`;

/** The room from above, with the names on the tables. The board is at the top. */
export function SeatDrawing({ room, tables }: { room: Room; tables: readonly Seated[] }) {
  // A little less than all of it, so there is still air between the tables.
  const grow = Math.max(1, roomToGrow(room, tables) * 0.97);
  const size = {
    aspectRatio: `${room.width} / ${room.depth}`,
    "--life-size": (FOOTPRINT.width / room.width) * 100,
    "--grow": grow,
  } as CSSProperties;

  return (
    <div className="drawing">
      <p className="board">{texts.plan.board}</p>
      <div className="walls model" style={size}>
        <div className="windows" />
        <div className="daylight" />
        {tables.map(({ x, y, names }, i) => (
          <div
            key={i}
            className="desk"
            role="group"
            aria-label={texts.plan.table(i + 1)}
            style={
              { "--x": percent(x, room.width), "--y": percent(y, room.depth) } as CSSProperties
            }
          >
            <div className="top">
              {names.map((name, seat) => (
                <span key={seat} className={name ? "name" : "name nobody"}>
                  {name && <b style={{ "--letters": textWidth(name) } as CSSProperties}>{name}</b>}
                </span>
              ))}
            </div>
            <span className="number" aria-hidden>
              {i + 1}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

import { useState } from "react";
import type { Room, Spot } from "../../../../../room/room";
import { texts } from "../../../../../texts";
import { teacherTexts } from "../../../../../texts/teacher";
import { placeIn, Walls } from "../../../../_components/seat-drawing";
import { mark } from "../_lib/mark";
import type { TableMode } from "../_lib/use-table-mode";
import { RoomFigure } from "./room-figure";
import styles from "./tables-drawing.module.css";

type Props = {
  room: Room;
  tables: readonly Spot[];
  mode: TableMode;
  onUndo: (() => void) | null;
};

/** The room, where the teacher moves the tables. They have their true size, and nobody sits there. */
export function TablesDrawing({ room, tables, mode, onUndo }: Props) {
  const { chosen, lifted, press } = mode;
  const [visited, setVisited] = useState(1);
  return (
    <RoomFigure
      room={room}
      title={teacherTexts.tables.open}
      line={teacherTexts.tables.forAll}
      onUndo={onUndo}
      help={teacherTexts.tables.steer}
      state={{ "data-fits": true, "data-dragging": lifted !== null }}
    >
      <div className="drawing-space">
        <Walls room={room} grow={1}>
          {lifted?.landing && (
            <div className={`desk ${styles.landing}`} style={placeIn(room, lifted.landing)} />
          )}
          {tables.map((spot, i) => {
            const table = i + 1;
            return (
              <button
                key={table}
                type="button"
                className={`desk ${styles.table}`}
                style={placeIn(room, spot)}
                data-table={table}
                data-steer
                data-lifted={mark(lifted?.table === table)}
                aria-label={texts.plan.table(table)}
                aria-pressed={table === chosen}
                tabIndex={table === visited ? 0 : -1}
                onFocus={() => setVisited(table)}
                onClick={() => press(table)}
              >
                <span className={styles.top}>{table}</span>
                <i />
                <i />
              </button>
            );
          })}
        </Walls>
      </div>
    </RoomFigure>
  );
}

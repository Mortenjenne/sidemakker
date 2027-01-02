import { type CSSProperties, useState } from "react";
import { tablesBeside, tablesInLine } from "../../../../../room/moving";
import type { Room, Spot } from "../../../../../room/room";
import { texts } from "../../../../../texts";
import { teacherTexts } from "../../../../../texts/teacher";
import { NameOnTable, placeIn, Walls } from "../../../../_components/seat-drawing";
import { mark } from "../_lib/mark";
import type { TableMode } from "../_lib/use-table-mode";
import type { TableWithNames } from "./plan-drawing";
import { RoomFigure } from "./room-figure";
import styles from "./tables-drawing.module.css";

type Props = {
  room: Room;
  tables: readonly TableWithNames[];
  mode: TableMode;
  onUndo: (() => void) | null;
};

/** The room, where the teacher moves the tables. They have their true size, and nobody is moved. */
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
          {lifted?.landing && <Lines {...{ room, tables }} {...lifted} at={lifted.landing} />}
          <Together room={room} spots={together(tables, mode)} />
          {tables.map(({ names, ...spot }, i) => {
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
                aria-label={labelOf(table, names)}
                aria-pressed={table === chosen}
                tabIndex={table === visited ? 0 : -1}
                onFocus={() => setVisited(table)}
                onClick={() => press(table)}
              >
                <Top table={table} names={names} />
              </button>
            );
          })}
        </Walls>
      </div>
    </RoomFigure>
  );
}

/** The names, the number and the chairs. Without names, or space for them, the number is large. */
function Top({ table, names }: { table: number; names: TableWithNames["names"] }) {
  return (
    <>
      <span className={styles.top} data-named={mark(names.some((name) => name !== null))}>
        {names.map((name, side) => (
          <span key={side} className={styles.name}>
            {name && <NameOnTable name={name} />}
          </span>
        ))}
        <span className={styles.number}>{table}</span>
      </span>
      {names.map((name, side) => (
        <i key={side} data-taken={mark(name !== null)} />
      ))}
    </>
  );
}

type LinesProps = { room: Room; tables: readonly Spot[]; table: number; at: Spot };

/** A line from the table in the air to each one that it is in line with. Seen in the gap between. */
function Lines({ room, tables, table, at }: LinesProps) {
  return tablesInLine(tables, table, at).map((other) => {
    const to = tables[other - 1]!;
    const middle = { x: (at.x + to.x) / 2, y: (at.y + to.y) / 2 };
    const long = {
      "--wide": `${(Math.abs(at.x - to.x) / room.width) * 100}%`,
      "--deep": `${(Math.abs(at.y - to.y) / room.depth) * 100}%`,
    };
    const style = { ...placeIn(room, middle), ...long } as CSSProperties;
    return <div key={other} className={styles.line} style={style} data-line />;
  });
}

/** One frame around the tables that stand together: every edge first, so none is drawn between two. */
function Together({ room, spots }: { room: Room; spots: readonly Spot[] }) {
  return ["edge", "inside"].map((part) =>
    spots.map((spot, i) => (
      <div
        key={`${part} ${i}`}
        className={`desk ${styles[part]}`}
        style={placeIn(room, spot)}
        data-together={mark(part === "edge")}
      />
    )),
  );
}

/** The table that is held or chosen, and those it stands together with. None if it stands alone. */
function together(tables: readonly Spot[], { chosen, lifted }: TableMode): Spot[] {
  const table = lifted ? lifted.table : chosen;
  const at = lifted ? lifted.landing : chosen && tables[chosen - 1];
  if (!table || !at) return [];
  const beside = tablesBeside(tables, table, at).map((other) => tables[other - 1]!);
  return beside.length > 0 ? [at, ...beside] : [];
}

const labelOf = (table: number, names: TableWithNames["names"]) =>
  [texts.plan.table(table), teacherTexts.tables.names(names.filter((name) => name !== null))]
    .filter(Boolean)
    .join(", ");

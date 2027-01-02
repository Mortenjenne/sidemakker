import { type CSSProperties, useState } from "react";
import { linesTo, tablesBeside } from "../../../../../room/moving";
import {
  tableKey,
  tableNumber,
  type Room,
  type Spot,
  type Standing,
} from "../../../../../room/room";
import { texts } from "../../../../../texts";
import { teacherTexts } from "../../../../../texts/teacher";
import { tableClass, NameOnTable, placeIn, Walls } from "../../../../_components/seat-drawing";
import { nameShares } from "../../../../_lib/name-share";
import { mark } from "../_lib/mark";
import type { TableMode } from "../_lib/use-table-mode";
import { Metres } from "./metres";
import type { TableWithNames } from "./plan-drawing";
import { RoomFigure } from "./room-figure";
import styles from "./tables-drawing.module.css";

type Props = {
  room: Room;
  tables: readonly TableWithNames[];
  mode: TableMode;
  onUndo: (() => void) | null;
  canMove: boolean;
};

/** The room, where the teacher moves the tables. They have their true size, and nobody is moved. */
export function TablesDrawing({ room, tables, mode, onUndo, canMove }: Props) {
  const { lifted } = mode;
  const [visited, setVisited] = useState(1);
  const shares = nameShares(tables, 1);
  const landing = lifted?.landing && { ...tables[lifted.table - 1]!, ...lifted.landing };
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
          {landing && (
            <div
              className={`${tableClass(landing)} ${styles.landing}`}
              style={placeIn(room, landing)}
            />
          )}
          {landing && <Lines {...{ room, tables }} table={lifted.table} at={landing} />}
          <Together room={room} tables={together(tables, mode)} />
          {tables.map((table, i) => (
            <TableButton
              key={tableKey(table, i + 1)}
              {...{ room, table, mode, canMove }}
              position={i + 1}
              share={shares[i]}
              isStop={i + 1 === Math.min(visited, tables.length)}
              onFocus={() => setVisited(i + 1)}
            />
          ))}
          <Metres room={room} />
        </Walls>
      </div>
    </RoomFigure>
  );
}

type ButtonProps = Pick<Props, "room" | "mode" | "canMove"> & {
  table: TableWithNames;
  position: number;
  share?: number;
  isStop: boolean;
  onFocus: () => void;
};

function TableButton({
  table,
  room,
  mode,
  position,
  share,
  isStop,
  canMove,
  onFocus,
}: ButtonProps) {
  const number = tableNumber(table, position);
  return (
    <button
      type="button"
      className={`${tableClass(table)} ${styles.table}`}
      style={placeIn(room, table, share)}
      data-table={canMove ? position : undefined}
      data-table-key={tableKey(table, position)}
      data-steer
      data-lifted={mark(mode.lifted?.table === position)}
      aria-label={labelOf(number, table.names)}
      aria-pressed={position === mode.chosen}
      aria-disabled={!canMove}
      tabIndex={isStop ? 0 : -1}
      onFocus={onFocus}
      onClick={() => canMove && mode.press(position)}
    >
      <Top table={number} names={table.names} />
    </button>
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

type LinesProps = { room: Room; tables: readonly Standing[]; table: number; at: Spot };

/** What the table in the air is in line with: a line along what the two have in common. */
function Lines({ room, tables, table, at }: LinesProps) {
  return linesTo(tables, table, at).map(({ from, to }, i) => {
    const middle = { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 };
    const [right, down] = [to.x - from.x, to.y - from.y];
    const line = {
      "--long": `${(Math.hypot(right, down) / room.width) * 100}%`,
      rotate: `${Math.atan2(down, right)}rad`,
    };
    const style = { ...placeIn(room, middle), ...line } as CSSProperties;
    return <div key={i} className={styles.line} style={style} data-line />;
  });
}

/** One frame around the tables that stand together: every edge first, so none is drawn between two. */
function Together({ room, tables }: { room: Room; tables: readonly Standing[] }) {
  return ["edge", "inside"].map((part) =>
    tables.map((standing, i) => (
      <div
        key={`${part} ${i}`}
        className={`${tableClass(standing)} ${styles[part]}`}
        style={placeIn(room, standing)}
        data-together={mark(part === "edge")}
      />
    )),
  );
}

/** The table that is held or chosen, and those it stands together with. None if it stands alone. */
function together(tables: readonly Standing[], { chosen, lifted }: TableMode): Standing[] {
  const table = lifted ? lifted.table : chosen;
  const stands = table && tables[table - 1];
  const at = lifted ? lifted.landing : stands;
  if (!stands || !at) return [];
  const beside = tablesBeside(tables, table, at).map((other) => tables[other - 1]!);
  return beside.length > 0 ? [{ ...stands, x: at.x, y: at.y }, ...beside] : [];
}

const labelOf = (table: number, names: TableWithNames["names"]) =>
  [texts.plan.table(table), teacherTexts.tables.names(names.filter((name) => name !== null))]
    .filter(Boolean)
    .join(", ");

import { useRef, useState } from "react";
import { toast } from "sonner";
import { isSameRoom, moveTable } from "../../../../../room/moving";
import type { Standing, Table } from "../../../../../room/room";
import type { PlannerData } from "../../../../../server/planner";
import type { EditedTables, MovedTable, TableMove } from "../../../../../server/room";
import { teacherTexts } from "../../../../../texts/teacher";
import { MOVE_TABLE } from "../../../_lib/addresses";
import { askServer } from "../../../_lib/ask-server";
import { glideTables } from "./glide";
import { type Saving, useAskBeforeLeaving } from "./use-saving";

export type Tables = ReturnType<typeof useTables>;

type How = {
  /** The same move goes on, as when an arrow is held down. Then all of it is taken back at once. */
  isMore?: boolean;
  /** What happens in the same picture. */
  also?: () => void;
};

/** How the tables stand, for every class in the room. A move shows at once, and is then saved. */
export function useTables(data: PlannerData) {
  const { classId, room } = data;
  const picture = useRoomPicture(data);
  const { now, show, tableVersion } = picture;
  const editing = useRef(false);
  const undo = useTableUndo(move);
  const { saving, save, saveWaiting } = useMoves(showAsSaved);

  /** As the server has them. Another window may have moved some. */
  function showAsSaved({ isMoved, tables, stale }: MovedTable) {
    if (stale) return picture.markStale();
    if (!isMoved) {
      undo.forgetUndo();
      tellChanged();
    }
    if (!isSameRoom(tables, now())) show(tables);
  }

  /** Turns the table too if `to` has an angle. False if the spot isn't free. Then nothing happens. */
  function move(table: number, to: Standing, { isMore = false, also }: How = {}): boolean {
    if (picture.isStale || editing.current) return false;
    const from = now()[table - 1];
    const next = moveTable(now(), table, to, room);
    if (!from || !next) return false;
    show(next, also);
    undo.rememberMove(table, wayBack(from, to), isMore);
    save({ classId, table, to, tableVersion });
    return true;
  }

  function applyEdit(answer: Extract<EditedTables, { status: "changed" }>, also: () => void) {
    show(answer.tables, () => {
      picture.setTableVersion(answer.tableVersion);
      undo.rememberAddition(answer.chosen);
      also();
    });
  }

  return { ...picture, ...undo, move, editing, applyEdit, saving, saveWaiting };
}

function useRoomPicture({ tables, tableVersion: atFirst }: PlannerData) {
  const [spots, setSpots] = useState(tables);
  const [tableVersion, setTableVersion] = useState(atFirst);
  const [isStale, setStale] = useState(false);
  // An arrow that is held down is quicker than the picture.
  const newest = useRef(spots);
  function show(next: Table[], also = () => {}) {
    newest.current = next;
    glideTables(() => {
      also();
      setSpots(next);
    });
  }
  return {
    spots,
    now: () => newest.current,
    show,
    tableVersion,
    setTableVersion,
    isStale,
    markStale: () => setStale(true),
  };
}

/** Only the last change can be taken back, and it may have been a move or an addition. */
function useTableUndo(move: (table: number, to: Standing) => boolean) {
  const [last, setLast] = useState<{ table: number; from: Standing | null } | null>(null);
  const [added, setAdded] = useState<number | null>(null);
  function undo(): boolean {
    if (!last?.from) return false;
    const isBack = move(last.table, last.from);
    setLast({ table: last.table, from: null });
    // Another window has put a table there since.
    if (!isBack) tellChanged();
    return isBack;
  }

  return {
    undo,
    added,
    canUndo: Boolean(last?.from) || added !== null,
    /** True if the last change was to a table, also when that has been taken back. */
    isLast: last !== null || added !== null,
    /** The plan was changed, so that is what can be taken back now. */
    forgetUndo: () => {
      setLast(null);
      setAdded(null);
    },
    rememberMove: (table: number, from: Standing, isMore: boolean) => {
      setAdded(null);
      setLast((before) =>
        isMore && before?.table === table && before.from ? before : { table, from },
      );
    },
    rememberAddition: (table: number | null) => {
      setLast(null);
      setAdded(table);
    },
  };
}

/** A move says nothing about the angle, because another window may have turned the table since. */
const wayBack = ({ x, y, angle = 0 }: Standing, to: Standing): Standing =>
  to.angle === undefined ? { x, y } : { x, y, angle };

const tellChanged = () => toast.error(teacherTexts.tables.changed, { id: "tables" });

/** Sends the moves one at a time, in order, because one table may have made space for the next. */
function useMoves(onSaved: (answer: MovedTable) => void) {
  const waiting = useRef<TableMove[]>([]);
  const working = useRef<Promise<boolean>>(null);
  const [saving, setSaving] = useState<Saving>("saved");
  useAskBeforeLeaving(saving !== "saved");

  function save(move: TableMove) {
    // Only how a table stands in the end matters, when it is moved and turned several times in a row.
    const before = waiting.current.at(-1);
    const isSame = before?.table === move.table;
    if (isSame) waiting.current.pop();
    waiting.current.push(isSame ? { ...move, to: { ...before.to, ...move.to } } : move);
    void saveWaiting();
  }

  /**
   * Sends the moves that are left. False if they aren't saved, or if the tables don't stand as the
   * teacher thought, because another window had taken a spot.
   */
  function saveWaiting(): Promise<boolean> {
    working.current ??= work().finally(() => void (working.current = null));
    return working.current;
  }

  async function work(): Promise<boolean> {
    let isAsShown = true;
    for (let move = waiting.current.shift(); move; move = waiting.current.shift()) {
      setSaving("saving");
      const answer = await askServer<MovedTable>(MOVE_TABLE, move);
      if (answer === null || answer === "no answer") {
        waiting.current.unshift(move);
        setSaving("failed");
        return false;
      }
      // What was moved since then was moved in a room that isn't like that.
      if (!answer.isMoved) {
        waiting.current = [];
        isAsShown = false;
      }
      if (waiting.current.length === 0) onSaved(answer);
    }
    setSaving("saved");
    return isAsShown;
  }

  return { saving, save, saveWaiting };
}

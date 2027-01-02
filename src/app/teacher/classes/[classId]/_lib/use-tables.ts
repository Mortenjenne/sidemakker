import { useRef, useState } from "react";
import { toast } from "sonner";
import { isSameRoom, moveTable } from "../../../../../room/moving";
import type { Spot } from "../../../../../room/room";
import type { PlannerData } from "../../../../../server/planner";
import type { MovedTable, TableMove } from "../../../../../server/room";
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
export function useTables({ classId, room, tables: atFirst }: PlannerData) {
  const [spots, setSpots] = useState(atFirst);
  /** The same, for an arrow that is held down: it is quicker than the picture. */
  const newest = useRef(spots);
  /** The last move, until it is taken back. Null when the last change was to the plan. */
  const [last, setLast] = useState<{ table: number; from: Spot | null } | null>(null);
  const { saving, save, saveWaiting } = useMoves(showAsSaved);

  function show(next: Spot[], also = () => {}) {
    newest.current = next;
    glideTables(() => {
      also();
      setSpots(next);
    });
  }

  /** As the server has them. Another window may have moved some. */
  function showAsSaved({ isMoved, tables }: MovedTable) {
    if (!isMoved) {
      setLast(null);
      tellChanged();
    }
    if (!isSameRoom(tables, newest.current)) show(tables);
  }

  /** False if the spot isn't free. Then nothing happens. */
  function move(table: number, to: Spot, { isMore = false, also }: How = {}): boolean {
    const from = newest.current[table - 1];
    const next = moveTable(newest.current, table, to, room);
    if (!from || !next) return false;
    show(next, also);
    setLast((before) =>
      isMore && before?.table === table && before.from ? before : { table, from },
    );
    save({ classId, table, to });
    return true;
  }

  function undo(): boolean {
    if (!last?.from) return false;
    const isBack = move(last.table, last.from);
    setLast({ table: last.table, from: null });
    // Another window has put a table there since.
    if (!isBack) tellChanged();
    return isBack;
  }

  return {
    spots,
    now: () => newest.current,
    move,
    undo,
    canUndo: Boolean(last?.from),
    /** True if the last change was to a table, also when that has been taken back. */
    isLast: last !== null,
    /** The plan was changed, so that is what can be taken back now. */
    forgetUndo: () => setLast(null),
    saving,
    saveWaiting,
  };
}

const tellChanged = () => toast.error(teacherTexts.tables.changed, { id: "tables" });

/** Sends the moves one at a time, in order, because one table may have made space for the next. */
function useMoves(onSaved: (answer: MovedTable) => void) {
  const waiting = useRef<TableMove[]>([]);
  const working = useRef<Promise<boolean>>(null);
  const [saving, setSaving] = useState<Saving>("saved");
  useAskBeforeLeaving(saving !== "saved");

  function save(move: TableMove) {
    // Only where a table ends matters, when it is moved several times in a row.
    if (waiting.current.at(-1)?.table === move.table) waiting.current.pop();
    waiting.current.push(move);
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

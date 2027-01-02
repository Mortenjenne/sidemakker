import type { Room } from "../../../../../room/room";
import { teacherTexts } from "../../../../../texts/teacher";
import { forgetProblem } from "./tell-problem";
import type { Arranging } from "./use-arranging";
import type { usePlan } from "./use-plan";
import { useTableMode } from "./use-table-mode";
import type { Tables } from "./use-tables";
import { useUndoKey } from "./use-undo-key";

type Seating = { standing: Tables; plan: ReturnType<typeof usePlan>; arranging: Arranging };

/** The tables are moved in a mode of its own. "Fortryd" is about the last change, whatever it was. */
export function useMovingTables(room: Room, { standing, plan, arranging }: Seating) {
  const mode = useTableMode(arranging.area, room, standing, arranging.tell);
  const canUndo = standing.canUndo || (plan.canUndo && !mode.isOn);

  function undo() {
    if (!canUndo) return;
    mode.stopDrag();
    arranging.stopDrag();
    if (!standing.canUndo) plan.change({ type: "undo" }, arranging.forget);
    else if (!standing.undo()) return;
    arranging.tell(teacherTexts.moving.undone);
  }
  useUndoKey(undo);

  /** Nobody is moved, seated or published until the tables are done. */
  function moveTables() {
    arranging.stopDrag();
    arranging.forget();
    forgetProblem();
    mode.open();
  }

  return {
    mode,
    onUndo: canUndo ? undo : null,
    onMoveTables: plan.isPublishing ? null : moveTables,
  };
}

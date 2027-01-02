import { useContext, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { tableNumber, type Room } from "../../../../../room/room";
import type { EditedTables, TableChange } from "../../../../../server/room";
import { teacherTexts } from "../../../../../texts/teacher";
import { EDIT_TABLES } from "../../../_lib/addresses";
import { askServer } from "../../../_lib/ask-server";
import { BlockClassNavigation } from "../../../_lib/class-navigation";
import { forgetProblem } from "./tell-problem";
import type { Arranging } from "./use-arranging";
import type { usePlan } from "./use-plan";
import { useAskBeforeLeaving } from "./use-saving";
import { useTableMode, type TableMode } from "./use-table-mode";
import type { Tables } from "./use-tables";
import { useUndoKey } from "./use-undo-key";

type Seating = { standing: Tables; plan: ReturnType<typeof usePlan>; arranging: Arranging };
type Confirmation = Extract<EditedTables, { status: "confirm" }> & {
  table: number;
  number: number;
};
const texts = teacherTexts.tables;

/** The tables are moved in a mode of its own. "Fortryd" is about the last change, whatever it was. */
export function useMovingTables(classId: number, room: Room, seating: Seating) {
  const { standing, plan, arranging } = seating;
  const mode = useTableMode(arranging.area, room, standing, arranging.tell);
  const edits = useTableEdits(classId, seating, mode);
  const { isBusy, canEdit, edit } = edits;
  const canUndo =
    !isBusy &&
    (standing.added !== null ? canEdit : standing.canUndo || (plan.canUndo && !mode.isOn));

  function undo() {
    if (!canUndo) return;
    mode.stopDrag();
    arranging.stopDrag();
    if (standing.added !== null) return void edit({ kind: "undo add", table: standing.added });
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
    ...edits,
    mode,
    onUndo: canUndo ? undo : null,
    onMoveTables: plan.isPublishing || isBusy ? null : moveTables,
  };
}

function useTableEdits(classId: number, { standing, plan, arranging }: Seating, mode: TableMode) {
  const [isWorking, setWorking] = useState(false);
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const addButton = useRef<HTMLButtonElement>(null);
  useAskBeforeLeaving(isWorking);
  useBlockClassNavigation(
    isWorking || plan.isPublishing || plan.saving !== "saved" || standing.saving !== "saved",
  );
  const isBusy = isWorking || standing.isStale;
  const canEdit = !isBusy && !plan.isPublishing && plan.saving === "saved";

  async function edit(what: TableChange) {
    if (!canEdit || standing.editing.current) return;
    standing.editing.current = true;
    setWorking(true);
    mode.stopDrag();
    arranging.stopDrag();
    arranging.forget();
    try {
      if (!(await standing.saveWaiting())) return;
      const answer = await askServer<EditedTables>(EDIT_TABLES, {
        ...what,
        classId,
        tableVersion: standing.tableVersion,
      });
      showEdit(answer, what, { standing, plan, arranging }, mode, setConfirmation);
      if (
        answer &&
        answer !== "no answer" &&
        answer.status === "changed" &&
        what.kind === "remove"
      ) {
        addButton.current?.focus({ preventScroll: true });
      }
    } finally {
      standing.editing.current = false;
      setWorking(false);
    }
  }

  return {
    edit,
    isBusy,
    canEdit,
    isWorking,
    addButton,
    confirmation,
    cancelRemoval: () => setConfirmation(null),
  };
}

function showEdit(
  answer: EditedTables | null | "no answer",
  what: TableChange,
  { standing, plan, arranging }: Seating,
  mode: TableMode,
  confirm: (question: Confirmation | null) => void,
) {
  if (!answer || answer === "no answer" || answer.status === "stale") {
    confirm(null);
    standing.markStale();
  } else if (answer.status === "confirm") {
    if (what.kind === "remove") {
      const { table } = what;
      confirm({ ...answer, table, number: tableNumber(standing.now()[table - 1]!, table) });
    }
  } else if (answer.status === "changed") {
    confirm(null);
    standing.applyEdit(answer, () => {
      plan.showSaved(answer);
      mode.choose(answer.chosen);
    });
    const message =
      answer.chosen !== null
        ? texts.chosen(tableNumber(answer.tables[answer.chosen - 1]!, answer.chosen))
        : what.kind === "undo add"
          ? teacherTexts.moving.undone
          : texts.removed;
    arranging.tell(message);
  } else {
    toast.error(texts[answer.status], { id: "tables" });
  }
}

function useBlockClassNavigation(isUnsaved: boolean) {
  const blockNavigation = useContext(BlockClassNavigation);
  useEffect(() => blockNavigation(isUnsaved), [blockNavigation, isUnsaved]);
}

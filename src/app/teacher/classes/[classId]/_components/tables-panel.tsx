import type { Direction } from "../../../../../room/moving";
import { tableNumber } from "../../../../../room/room";
import { texts as everyones } from "../../../../../texts";
import { teacherTexts } from "../../../../../texts/teacher";
import { DeskIcon } from "../../../_components/desk-icon";
import { Question } from "../../../_components/question";
import { useHold } from "../_lib/use-hold";
import type { useMovingTables } from "../_lib/use-moving-tables";
import type { Tables } from "../_lib/use-tables";
import answer from "./answer.module.css";
import planner from "./planner.module.css";
import type { TableWithNames } from "./plan-drawing";
import { SaveFailed } from "./save-failed";
import styles from "./tables-panel.module.css";

const texts = teacherTexts.tables;
const DIRECTIONS: Direction[] = ["left", "up", "down", "right"];

type Props = {
  tables: readonly TableWithNames[];
  edits: ReturnType<typeof useMovingTables>;
  standing: Tables;
};

/** Beside the drawing while the tables are moved: the arrows, "Drej", and the way back to the students. */
export function TablesPanel({ tables, edits, standing }: Props) {
  const { mode, isBusy } = edits;
  const position = mode.chosen ?? 0;
  const table = tables[position - 1];
  const name = table ? everyones.plan.table(tableNumber(table, position)) : texts.choose;
  return (
    <div className={planner.class}>
      <p className={styles.how}>{texts.how}</p>
      <div className={styles.bar}>
        <Selection {...{ table, name, standing }} isWorking={edits.isWorking} />
        <EditButtons edits={edits} canRemove={Boolean(table) && tables.length > 1} />
        <Movement mode={mode} isOff={!table || isBusy} name={name} />
        <button
          ref={mode.closer}
          className={`press workspace-action ${styles.done}`}
          aria-disabled={isBusy}
          onClick={() => !isBusy && mode.close()}
        >
          <DeskIcon name="check" />
          {texts.done}
        </button>
        {standing.saving === "failed" && (
          <SaveFailed text={texts.failed} onSaveAgain={() => void standing.saveWaiting()} />
        )}
      </div>
    </div>
  );
}

function Movement({
  mode,
  isOff,
  name,
}: {
  mode: Props["edits"]["mode"];
  isOff: boolean;
  name: string;
}) {
  return (
    <div className={styles.movement}>
      <div className={styles.arrows} role="group" aria-label={name}>
        {DIRECTIONS.map((direction) => (
          <Arrow
            key={direction}
            direction={direction}
            isOff={isOff}
            step={(isMore) => !isOff && mode.step(direction, isMore)}
          />
        ))}
      </div>
      <button
        type="button"
        className={`press workspace-action secondary ${styles.turn}`}
        aria-disabled={isOff}
        title={texts.turnHow}
        onClick={() => !isOff && mode.turn()}
      >
        <DeskIcon name="turn" />
        {texts.turn}
      </button>
    </div>
  );
}

function Selection({
  table,
  name,
  standing,
  isWorking,
}: Pick<Props, "standing"> & {
  table: TableWithNames | undefined;
  name: string;
  isWorking: boolean;
}) {
  const names = table?.names.filter((each) => each !== null) ?? [];
  const state = isWorking ? "saving" : standing.saving;
  return (
    <div className={styles.selection} data-selected={table !== undefined}>
      <span className={styles.icon}>
        <DeskIcon name="table" />
      </span>
      <div className={styles.identity}>
        <div className={styles.title}>
          <strong>{name}</strong>
          <p className={styles.status} role="status">
            {(standing.isLast || isWorking) && state !== "failed" && (
              <span key={state} className={state === "saving" ? answer.saving : answer.saved}>
                {teacherTexts[state]}
              </span>
            )}
          </p>
        </div>
        {names.length > 0 && <p className={styles.names}>{texts.names(names)}</p>}
      </div>
    </div>
  );
}

function EditButtons({ edits, canRemove }: Pick<Props, "edits"> & { canRemove: boolean }) {
  const { chosen } = edits.mode;
  return (
    <div className={styles.edits}>
      <button
        ref={edits.addButton}
        type="button"
        className="press workspace-action secondary"
        aria-disabled={!edits.canEdit}
        onClick={() => void edits.edit({ kind: "add" })}
      >
        <DeskIcon name="add" />
        {texts.add}
      </button>
      <button
        type="button"
        className={`press workspace-action secondary ${styles.remove}`}
        aria-disabled={!edits.canEdit || !canRemove}
        onClick={() =>
          canRemove && chosen !== null && void edits.edit({ kind: "remove", table: chosen })
        }
      >
        <DeskIcon name="remove" />
        {texts.remove}
      </button>
    </div>
  );
}

export function TableRemovalQuestion({ edits }: Pick<Props, "edits">) {
  const { confirmation } = edits;
  if (!confirmation) return null;
  return (
    <Question
      title={texts.removeWhich(confirmation.number)}
      consequence={<p>{texts.affected(confirmation.affected)}</p>}
      problem={null}
      no={texts.cancel}
      yes={texts.remove}
      isWaiting={edits.isWorking}
      onYes={() =>
        void edits.edit({
          kind: "remove",
          table: confirmation.table,
          confirmed: confirmation.confirmed,
        })
      }
      onClose={edits.cancelRemoval}
    />
  );
}

export function ReloadRoom() {
  return (
    <div className={planner.stale} role="alert">
      <p>{texts.reloadRoom}</p>
      <button className="press workspace-action secondary" onClick={() => location.reload()}>
        {texts.reload}
      </button>
    </div>
  );
}

type ArrowProps = {
  direction: Direction;
  isOff: boolean;
  step: (isMore: boolean) => boolean;
};

function Arrow({ direction, isOff, step }: ArrowProps) {
  return (
    <button
      type="button"
      className="press workspace-action secondary"
      data-direction={direction}
      aria-label={texts.arrows[direction]}
      aria-disabled={isOff}
      title={texts.arrows[direction]}
      {...useHold(step)}
    >
      <DeskIcon name={direction} />
    </button>
  );
}

import type { Direction } from "../../../../../room/moving";
import { texts as everyones } from "../../../../../texts";
import { teacherTexts } from "../../../../../texts/teacher";
import { DeskIcon } from "../../../_components/desk-icon";
import { useHold } from "../_lib/use-hold";
import type { TableMode } from "../_lib/use-table-mode";
import type { Tables } from "../_lib/use-tables";
import bar from "./action-bar.module.css";
import answer from "./answer.module.css";
import planner from "./planner.module.css";
import type { TableWithNames } from "./plan-drawing";
import { SaveFailed } from "./save-failed";
import styles from "./tables-panel.module.css";

const texts = teacherTexts.tables;
const DIRECTIONS: Direction[] = ["left", "up", "down", "right"];

type Props = { tables: readonly TableWithNames[]; mode: TableMode; standing: Tables };

/** Beside the drawing while the tables are moved: the arrows, "Drej", and the way back to the students. */
export function TablesPanel({ tables, mode, standing }: Props) {
  const { chosen, step, turn, closer, close } = mode;
  const { saving, isLast, saveWaiting } = standing;
  const name = chosen === null ? texts.choose : everyones.plan.table(chosen);
  const names = chosen === null ? [] : tables[chosen - 1]!.names.filter((each) => each !== null);
  return (
    <div className={planner.class}>
      <p className={styles.how}>{texts.how}</p>
      <div className={`${answer.answer} ${styles.answer}`}>
        <p role="status">
          {isLast && saving !== "failed" && (
            <span key={saving} className={saving === "saving" ? answer.saving : answer.saved}>
              {teacherTexts[saving]}
            </span>
          )}
        </p>
        {saving === "failed" && (
          <SaveFailed text={texts.failed} onSaveAgain={() => void saveWaiting()} />
        )}
      </div>
      <div className={`${bar.bar} ${styles.bar}`}>
        <p className={styles.name}>{[name, texts.names(names)].filter(Boolean).join(" · ")}</p>
        <div className={styles.arrows} role="group" aria-label={name}>
          {DIRECTIONS.map((direction) => (
            <Arrow
              key={direction}
              direction={direction}
              isOff={chosen === null}
              step={(isMore) => step(direction, isMore)}
            />
          ))}
        </div>
        <button
          type="button"
          className={`press workspace-action secondary ${styles.turn}`}
          aria-disabled={chosen === null}
          title={texts.turnHow}
          onClick={turn}
        >
          <DeskIcon name="turn" />
          {texts.turn}
        </button>
        <button ref={closer} className={`press workspace-action ${styles.done}`} onClick={close}>
          {texts.done}
        </button>
      </div>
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
      aria-label={texts.arrows[direction]}
      aria-disabled={isOff}
      title={texts.arrows[direction]}
      {...useHold(step)}
    >
      <DeskIcon name={direction} />
    </button>
  );
}

import { teacherTexts } from "../../../../../texts/teacher";
import styles from "./answer.module.css";
import type { Saving } from "../_lib/use-saving";

type Table = { names: readonly [string | null, string | null] };

type Props = {
  /** How many times the teacher has asked for a new plan. */
  presses: number;
  saving: Saving;
  classSize: number;
  withoutSeat: number;
  tables: readonly Table[];
  onSaveAgain: () => void;
};

/** Tells how it went: who has a seat, and whether the plan is saved. */
export function Answer(props: Props) {
  const { presses, saving, classSize, withoutSeat, tables, onSaveAgain } = props;
  return (
    <div className={styles.answer}>
      <p role="status">
        {/* New words for every press, so a screen reader reads them again when they are the same. */}
        <span key={presses}>
          {withoutSeat > 0 ? teacherTexts.waiting(withoutSeat) : describe(tables)}
        </span>{" "}
        {withoutSeat < classSize && saving !== "failed" && (
          <span key={saving} className={saving === "saving" ? styles.saving : undefined}>
            {teacherTexts[saving]}
          </span>
        )}
      </p>
      {saving === "failed" && (
        <div className={styles.failed} role="alert">
          <p>{teacherTexts.failed}</p>
          <button className="press small" onClick={onSaveAgain}>
            {teacherTexts.retry}
          </button>
        </div>
      )}
    </div>
  );
}

function describe(tables: readonly Table[]): string {
  const students = tables.flatMap(({ names }) => names).filter((name) => name !== null).length;
  const [left, right] =
    tables.find(({ names: [one, other] }) => (one === null) !== (other === null))?.names ?? [];
  const alone = left ?? right;
  return alone ? teacherTexts.seatedButOne(students, alone) : teacherTexts.seated(students);
}

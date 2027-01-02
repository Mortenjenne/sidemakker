import { teacherTexts } from "../../../../../texts/teacher";
import styles from "./answer.module.css";
import type { Saving } from "../_lib/use-saving";

type Table = { names: readonly [string | null, string | null] };

type Props = {
  /** How many times everyone has been given a new seat. */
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
          <span key={saving} className={saving === "saving" ? styles.saving : styles.saved}>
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
  const alone = tables.flatMap(({ names: [left, right] }) =>
    left !== null && right !== null ? [] : [left ?? right].filter((name) => name !== null),
  );
  // By hand there can be more than one.
  if (alone.length > 1) return teacherTexts.seatedButSome(students, alone.length);
  return alone[0] ? teacherTexts.seatedButOne(students, alone[0]) : teacherTexts.seated(students);
}

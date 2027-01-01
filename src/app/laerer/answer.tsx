import { teacherTexts } from "../../texts/teacher";
import styles from "./answer.module.css";
import type { Problem } from "./plan";
import type { Saving } from "./use-saving";

type Table = { names: readonly [string | null, string | null] };

type Props = {
  problem: Problem | null;
  /** How many times the teacher has asked for a new plan. */
  presses: number;
  saving: Saving;
  /** How many there are in the class, and how many of them have no seat. */
  students: number;
  waiting: number;
  tables: readonly Table[];
  onSaveAgain: () => void;
};

/** Tells how it went: who has a seat, and whether the plan is saved. */
export function Answer(props: Props) {
  const { problem, presses, saving, students, waiting, tables, onSaveAgain } = props;
  return (
    <div className={styles.answer}>
      {problem ? (
        <p role="alert" key={presses}>
          {explain(problem, tables.length * 2, students)}
        </p>
      ) : (
        <p role="status">
          {/* New words for every press, so a screen reader reads them again when they are the same. */}
          <span key={presses}>
            {waiting > 0 ? teacherTexts.waiting(waiting) : describe(tables)}
          </span>{" "}
          {waiting < students && saving !== "failed" && (
            <span key={saving} className={saving === "saving" ? styles.saving : undefined}>
              {teacherTexts[saving]}
            </span>
          )}
        </p>
      )}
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

function explain(problem: Problem, seats: number, students: number): string {
  if (problem.reason === "rules") return teacherTexts.impossible;
  return teacherTexts.missing(problem.missing, seats, students);
}

function describe(tables: readonly Table[]): string {
  const students = tables.flatMap(({ names }) => names).filter((name) => name !== null).length;
  const [left, right] =
    tables.find(({ names: [one, other] }) => (one === null) !== (other === null))?.names ?? [];
  const alone = left ?? right;
  return alone ? teacherTexts.seatedButOne(students, alone) : teacherTexts.seated(students);
}

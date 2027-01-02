import { useId, useRef, useState } from "react";
import { explain } from "../../../../../seating/explain";
import type { Student } from "../../../../../server/planner";
import type { Rule } from "../../../../../server/rules";
import { teacherTexts } from "../../../../../texts/teacher";
import { openAtOnce } from "../../../_lib/open-at-once";
import { isStillIn } from "../_lib/focus";
import { useCover } from "../_lib/use-cover";
import { tellInCorner, type useRules } from "../_lib/use-rules";
import { InTheWay } from "./in-the-way";
import styles from "./solve-rules.module.css";

const texts = teacherTexts.rules;

type Props = {
  students: Student[];
  rules: ReturnType<typeof useRules>;
  /** What the button says that gives everyone a seat. */
  seat: string;
  onSeat: () => void;
  onClose: () => void;
};

/** Shows which rules are in each other's way, and lets the teacher remove one without leaving the plan. */
export function SolveRules({ students, rules, seat, onSeat, onClose }: Props) {
  const { isShown, show } = useCover();
  const id = useId();
  const title = useRef<HTMLHeadingElement>(null);
  const ids = students.map((student) => student.id);
  const group = isShown ? explain(ids, rules.rules) : null;

  function uncover() {
    show();
    // The button is gone now, and the keyboard needs somewhere to be.
    title.current?.focus();
  }

  return (
    <dialog ref={openAtOnce} className={styles.dialog} aria-labelledby={id} onClose={onClose}>
      <h2 id={id} ref={title} tabIndex={-1}>
        {isShown && !group ? texts.solved : teacherTexts.cannotFollow}
      </h2>
      <div className={styles.content}>
        {isShown ? (
          <Shown
            {...{ rules, group }}
            classSize={students.length}
            onGone={() => title.current?.focus()}
          />
        ) : (
          <p>{texts.hidden}</p>
        )}
      </div>
      <form method="dialog" className={styles.answers}>
        <button className="press workspace-action secondary">{texts.close}</button>
        {!isShown && (
          <button type="button" className="press workspace-action" onClick={uncover}>
            {texts.show}
          </button>
        )}
        {isShown && !group && (
          <button className="press workspace-action" onClick={onSeat}>
            {seat}
          </button>
        )}
      </form>
    </dialog>
  );
}

type ShownProps = {
  rules: Props["rules"];
  group: ReturnType<typeof explain>;
  classSize: number;
  onGone: () => void;
};

function Shown({ rules: { nameOf, remove }, group, classSize, onGone }: ShownProps) {
  const [problem, setProblem] = useState<string | null>(null);

  async function removeAndMoveOn(rule: Rule, button: Element) {
    setProblem(null);
    // A message in the corner would be behind the dialog, unless it was closed before the answer.
    const tell = (why: string) => (button.isConnected ? setProblem(why) : tellInCorner(why));
    const isGone = await remove(rule, tell);
    if (isGone && isStillIn(button)) onGone();
  }

  return (
    <>
      {problem && (
        <p role="alert" className={styles.wrong}>
          {problem}
        </p>
      )}
      <InTheWay
        group={group}
        classSize={classSize}
        nameOf={nameOf}
        onRemove={(rule, button) => void removeAndMoveOn(rule, button)}
      >
        <p>{texts.nowSeat}</p>
      </InTheWay>
    </>
  );
}

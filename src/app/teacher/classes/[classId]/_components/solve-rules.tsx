import { useId, useRef, useState, type MouseEvent } from "react";
import { explain } from "../../../../../seating/explain";
import type { StudentId } from "../../../../../seating/pairs";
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
  /** The seats that are kept. */
  locked: ReadonlyMap<StudentId, number>;
  onUnlock: () => void;
  /** What the button says that gives everyone a seat. */
  seat: string;
  onSeat: () => void;
  onClose: () => void;
};

/** Why everyone can't be seated. The locks are only blamed when the rules can be followed without them. */
function whatIsInTheWay({ students, rules: { rules }, locked }: Props) {
  const ids = students.map(({ id }) => id);
  const group = explain(ids, rules);
  return group ? { group, locked: 0 } : { group: explain(ids, rules, locked), locked: locked.size };
}

/**
 * Shows which rules are in the way of each other or of the locks, and lets the teacher remove one or
 * unlock everyone without leaving the plan.
 */
export function SolveRules(props: Props) {
  const { students, rules, onUnlock, seat, onSeat, onClose } = props;
  const { isShown, show } = useCover();
  const id = useId();
  const title = useRef<HTMLHeadingElement>(null);
  const { group, locked } = isShown ? whatIsInTheWay(props) : { group: null, locked: 0 };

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
            {...{ rules, group, locked }}
            classSize={students.length}
            onGone={() => title.current?.focus()}
          />
        ) : (
          <p>{texts.hidden}</p>
        )}
      </div>
      <Answers
        {...{ isShown, locked, seat, onSeat }}
        isSolved={isShown && !group}
        onUncover={uncover}
        onUnlock={() => {
          onUnlock();
          title.current?.focus();
        }}
      />
    </dialog>
  );
}

const isFirst = ({ detail }: MouseEvent) => detail < 2;

type AnswersProps = Pick<Props, "seat" | "onSeat" | "onUnlock"> & {
  isShown: boolean;
  isSolved: boolean;
  /** How many locked students are in the way. */
  locked: number;
  onUncover: () => void;
};

/**
 * The buttons take each other's place, so the second half of a double click is never meant for the
 * one that has just come.
 */
function Answers({ isShown, isSolved, locked, seat, ...on }: AnswersProps) {
  return (
    <form method="dialog" className={styles.answers}>
      <button className="press workspace-action secondary">{texts.close}</button>
      {!isShown && (
        <button type="button" className="press workspace-action" onClick={on.onUncover}>
          {texts.show}
        </button>
      )}
      {isShown && !isSolved && locked > 0 && (
        <button
          type="button"
          className="press workspace-action"
          onClick={(event) => isFirst(event) && on.onUnlock()}
        >
          {texts.unlock(locked)}
        </button>
      )}
      {isSolved && (
        <button
          className="press workspace-action"
          onClick={(event) => (isFirst(event) ? on.onSeat() : event.preventDefault())}
        >
          {seat}
        </button>
      )}
    </form>
  );
}

type ShownProps = {
  rules: Props["rules"];
  group: ReturnType<typeof explain>;
  locked: number;
  classSize: number;
  onGone: () => void;
};

function Shown({ rules: { nameOf, remove }, group, locked, classSize, onGone }: ShownProps) {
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
        locked={locked}
        classSize={classSize}
        nameOf={nameOf}
        onRemove={(rule, button) => void removeAndMoveOn(rule, button)}
      >
        <p>{texts.nowSeat}</p>
      </InTheWay>
    </>
  );
}

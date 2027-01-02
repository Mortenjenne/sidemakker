import type { ReactNode } from "react";
import type { Rules } from "../../../../../seating/pairs";
import { teacherTexts } from "../../../../../texts/teacher";
import styles from "./in-the-way.module.css";
import { listByStudent } from "../_lib/list-rules";
import { RuleList, type RuleListProps } from "./rule-list";

const texts = teacherTexts.rules;

type Props = Pick<RuleListProps, "nameOf" | "onRemove"> & {
  /** The rules that can't be followed together, or null if all of them can. */
  group: Rules | null;
  classSize: number;
  /** How many are locked, when the rules could be followed without that. */
  lockedCount?: number;
  heading?: ReactNode;
  /** What to say when nothing is in the way. */
  children?: ReactNode;
};

/** Why the rules can't all be followed, and the ones to choose between. */
export function InTheWay({ group, classSize, lockedCount = 0, heading, children, ...list }: Props) {
  const rules = group ? listByStudent(group) : [];
  const [first, ...rest] = rules;
  const inAll = first?.pair.find((id) => rest.every(({ pair }) => pair.includes(id)));
  return (
    <>
      {/* Stays when the rules change, so a screen reader notices the new text. */}
      <div role="status" className={styles.why}>
        {group ? (
          <>
            {heading}
            {inAll && rest.length > 0 && <p>{texts.inAll(list.nameOf(inAll))}</p>}
            <p>
              {lockedCount > 0
                ? texts.whyLocked(rules.length, lockedCount)
                : texts.why(rules.length, classSize)}
            </p>
          </>
        ) : (
          children
        )}
      </div>
      {group && <RuleList {...list} label={texts.inTheWay} rules={rules} />}
    </>
  );
}

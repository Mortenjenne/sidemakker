"use client";

import { useRef } from "react";
import { byStudentName } from "../../../../../../names/names";
import { explain } from "../../../../../../seating/explain";
import type { Rules as AllRules } from "../../../../../../seating/pairs";
import type { Student } from "../../../../../../server/planner";
import type { Rule } from "../../../../../../server/rules";
import { teacherTexts } from "../../../../../../texts/teacher";
import { Notifications } from "../../../../_components/notifications";
import { useIsReady } from "../../../../_lib/use-is-ready";
import list from "../../_components/class-list.module.css";
import { InTheWay } from "../../_components/in-the-way";
import { RuleList, type RuleListProps } from "../../_components/rule-list";
import { isStillIn } from "../../_lib/focus";
import { listRules } from "../../_lib/list-rules";
import { useCover } from "../../_lib/use-cover";
import { useRules } from "../../_lib/use-rules";
import { namesIn } from "../../_lib/why-not";
import { NewRule } from "./new-rule";
import styles from "./rules.module.css";

const texts = teacherTexts.rules;

type Props = { classId: number; students: Student[]; rules: AllRules };

/**
 * The most private page in the app, and the class may be watching the screen. So it is covered every
 * time it opens, also after a reload or with the Back button, until the teacher asks for the rules.
 */
export function Rules(props: Props) {
  const { isShown, show: uncover } = useCover();
  const isReady = useIsReady();
  const title = useRef<HTMLHeadingElement>(null);

  function show() {
    uncover();
    // The button is gone now, and the keyboard needs somewhere to be.
    title.current?.focus();
  }

  return (
    <main className={list.page}>
      <div className={list.title}>
        <h2 ref={title} tabIndex={-1}>
          {teacherTexts.rulesTab}
        </h2>
      </div>
      {isShown ? (
        <OpenRules {...props} onGone={() => title.current?.focus({ preventScroll: true })} />
      ) : (
        <div className={list.cover}>
          <p>{texts.hidden}</p>
          <button
            type="button"
            className="press workspace-action secondary"
            disabled={!isReady}
            onClick={show}
          >
            {texts.show}
          </button>
        </div>
      )}
      <Notifications />
    </main>
  );
}

/** `onGone` is told when a rule is removed with the button that the keyboard was on. */
function OpenRules({ classId, students, rules: atFirst, onGone }: Props & { onGone: () => void }) {
  const { rules, nameOf, add, remove } = useRules(classId, students, atFirst);

  async function removeAndMoveOn(rule: Rule, button: Element) {
    const isGone = await remove(rule);
    if (isGone && isStillIn(button)) onGone();
  }

  return (
    <>
      <p className={list.help}>{texts.help}</p>
      {students.length < 2 ? <p>{texts.tooFew}</p> : <NewRule students={students} add={add} />}
      <AllLists
        students={students}
        rules={rules}
        nameOf={nameOf}
        onRemove={(rule, button) => void removeAndMoveOn(rule, button)}
      />
    </>
  );
}

type ListsProps = Pick<Props, "students" | "rules"> & Pick<RuleListProps, "nameOf" | "onRemove">;

/** All the rules. Those that can't be followed together come first, with the reason. */
function AllLists({ students, rules, nameOf, onRemove }: ListsProps) {
  const group = explain(
    students.map(({ id }) => id),
    rules,
  );
  const shown = new Set(group && listRules(group).map(({ pair }) => pair));
  const others = listRules(rules)
    .filter(({ pair }) => !shown.has(pair))
    .map((rule) => ({ rule, name: namesIn(rule.pair, nameOf).join(" ") }))
    .toSorted(byStudentName)
    .map(({ rule }) => rule);
  const same = { nameOf, onRemove };

  return (
    <>
      <InTheWay
        {...same}
        group={group}
        classSize={students.length}
        heading={<h3>{teacherTexts.cannotFollow}</h3>}
      />
      {group && others.length > 0 && <h3 className={styles.heading}>{texts.others}</h3>}
      {others.length > 0 && (
        <RuleList {...same} label={group ? texts.others : teacherTexts.rulesTab} rules={others} />
      )}
      {!group && others.length === 0 && <p>{texts.none}</p>}
    </>
  );
}

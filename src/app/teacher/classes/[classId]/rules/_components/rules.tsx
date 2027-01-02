"use client";

import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { byStudentName } from "../../../../../../names/names";
import { KINDS, type Rules as AllRules } from "../../../../../../seating/pairs";
import type { Student } from "../../../../../../server/planner";
import type { Rule } from "../../../../../../server/rules";
import { teacherTexts } from "../../../../../../texts/teacher";
import { DeskIcon } from "../../../../_components/desk-icon";
import { Notifications } from "../../../../_components/notifications";
import { useIsReady } from "../../../../_lib/use-is-ready";
import list from "../../_components/class-list.module.css";
import { isStillIn } from "../../_lib/focus";
import { useRules } from "../_lib/use-rules";
import { namesIn } from "../_lib/why-not";
import { NewRule } from "./new-rule";

const texts = teacherTexts.rules;

type Props = { classId: number; students: Student[]; rules: AllRules };

/**
 * The most private page in the app, and the class may be watching the screen. So it is covered every
 * time it opens, also after a reload or with the Back button, until the teacher asks for the rules.
 * That hides them from those who look at the screen, not from someone who has the teacher's computer.
 */
export function Rules(props: Props) {
  const [isShown, setShown] = useState(false);
  const isReady = useIsReady();
  const title = useRef<HTMLHeadingElement>(null);

  // The browser can keep the page and show it again as it was left, before anything here runs.
  useEffect(() => {
    const cover = () => flushSync(() => setShown(false));
    window.addEventListener("pagehide", cover);
    return () => window.removeEventListener("pagehide", cover);
  }, []);

  function show() {
    flushSync(() => setShown(true));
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
  const sentences = KINDS.flatMap((kind) => rules[kind].map((pair): Rule => ({ kind, pair })))
    .map((rule) => {
      const names = namesIn(rule.pair, nameOf);
      return { rule, names, name: names.join(" ") };
    })
    .toSorted(byStudentName);

  async function removeAndMoveOn(rule: Rule, button: Element) {
    const isGone = await remove(rule);
    if (isGone && isStillIn(button)) onGone();
  }

  return (
    <>
      <p className={list.help}>{texts.help}</p>
      {students.length < 2 ? <p>{texts.tooFew}</p> : <NewRule students={students} add={add} />}
      {sentences.length === 0 ? (
        <p>{texts.none}</p>
      ) : (
        <ul role="list" aria-label={teacherTexts.rulesTab} className={list.list}>
          {sentences.map(({ rule, names }) => (
            <li key={rule.pair.toSorted().join()}>
              <span>{texts.sentence[rule.kind](...names)}</span>
              <button
                type="button"
                className={list.icon}
                aria-label={texts.remove(...names)}
                title={texts.remove(...names)}
                onClick={({ currentTarget }) => void removeAndMoveOn(rule, currentTarget)}
              >
                <DeskIcon name="remove" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

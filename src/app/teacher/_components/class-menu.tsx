import { useId, useRef } from "react";
import type { ClassSummary } from "../../../server/classes";
import { teacherTexts } from "../../../texts/teacher";
import { useDeletion } from "../_lib/use-deletion";
import { useIsReady } from "../_lib/use-is-ready";
import styles from "./class-menu.module.css";
import { DeskIcon } from "./desk-icon";
import { Question } from "./question";

const texts = teacherTexts.deletion;

/** What is rarely done to a class, away from everything that is pressed every day. */
export function ClassMenu({ active }: { active: ClassSummary }) {
  const id = useId();
  const menu = useRef<HTMLDivElement>(null);
  const isReady = useIsReady();
  const deletion = useDeletion(active);
  const label = teacherTexts.classMenu(active.name);

  return (
    <>
      <button
        type="button"
        className={styles.opener}
        popoverTarget={id}
        aria-label={label}
        title={label}
      >
        <DeskIcon name="more" />
      </button>
      <div ref={menu} id={id} popover="auto" className={styles.menu}>
        <button
          type="button"
          disabled={!isReady}
          onClick={() => {
            // Closed first, so the keyboard comes back to the button above after the question.
            menu.current?.hidePopover();
            deletion.show(true);
          }}
        >
          <DeskIcon name="remove" />
          {texts.start}
        </button>
      </div>
      {deletion.isAsking && <DeleteQuestion name={active.name} deletion={deletion} />}
    </>
  );
}

type QuestionProps = { name: string; deletion: ReturnType<typeof useDeletion> };

function DeleteQuestion({ name, deletion }: QuestionProps) {
  const { isWaiting, problem, remove, show } = deletion;
  const id = useId();
  const box = useRef<HTMLInputElement>(null);
  return (
    <Question
      title={texts.question(name)}
      consequence={
        <>
          <p>{texts.consequence}</p>
          <p>{texts.backups}</p>
        </>
      }
      problem={problem}
      no={texts.cancel}
      yes={isWaiting ? texts.deleting : texts.start}
      isWaiting={isWaiting}
      onYes={async () => {
        if ((await remove(box.current?.value ?? "")) === "other name") box.current?.focus();
      }}
      onClose={() => show(false)}
    >
      <label htmlFor={id}>{texts.write(name)}</label>
      <input ref={box} id={id} readOnly={isWaiting} spellCheck={false} autoCorrect="off" />
    </Question>
  );
}

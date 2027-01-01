import { useId, useState } from "react";
import { teacherTexts } from "../../../../../texts/teacher";
import type { NewCode } from "../_lib/use-new-code";
import { BigCode } from "./big-code";
import { openAtOnce } from "./open-at-once";
import styles from "./sharing.module.css";

const texts = teacherTexts.share;

type Props = {
  address: string | null;
  code: string;
  newCode: NewCode;
  isPublishing: boolean;
};

/** Shows the class how to open the plan, or stops a code that has spread too far. */
export function Sharing({ address, code, newCode, isPublishing }: Props) {
  const [open, setOpen] = useState<"big code" | "question" | null>(null);
  const { isWaiting, problem, isUncertain, replace, forgetProblem } = newCode;
  // Both can change which code is the right one. The question can be closed before the answer comes.
  const isBlocked = isPublishing || isWaiting;
  const close = () => setOpen(null);

  function ask() {
    if (isBlocked) return;
    forgetProblem();
    setOpen("question");
  }

  return (
    <div className={styles.sharing}>
      {problem && !isUncertain && open === null && (
        <p role="alert" className={styles.wrong}>
          {problem}
        </p>
      )}
      {isUncertain ? (
        <p className={styles.wrong}>{texts.uncertain}</p>
      ) : address === null ? (
        <p>{texts.noAddress}</p>
      ) : (
        <button
          type="button"
          className="press workspace-action secondary"
          aria-disabled={isBlocked}
          onClick={() => !isBlocked && setOpen("big code")}
        >
          {texts.show}
        </button>
      )}
      <button type="button" className={styles.quiet} aria-disabled={isBlocked} onClick={ask}>
        {texts.newCode}
      </button>
      {open === "big code" && address !== null && (
        <BigCode address={address} code={code} onClose={close} />
      )}
      {open === "question" && (
        <Question
          isWaiting={isWaiting}
          problem={problem}
          onYes={async (dialog) => {
            if (await replace()) dialog?.close();
          }}
          onClose={close}
        />
      )}
    </div>
  );
}

type QuestionProps = {
  isWaiting: boolean;
  problem: string | null;
  onYes: (dialog: HTMLDialogElement | null) => void;
  onClose: () => void;
};

/** Asks first, because codes that are printed or written down stop working. */
function Question({ isWaiting, problem, onYes, onClose }: QuestionProps) {
  const id = useId();
  return (
    <dialog
      ref={openAtOnce}
      role="alertdialog"
      className={styles.question}
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-text`}
      onClose={onClose}
    >
      <h2 id={`${id}-title`}>{texts.question}</h2>
      <p id={`${id}-text`}>{texts.consequence}</p>
      <p role="alert" className={styles.wrong}>
        {problem}
      </p>
      <form method="dialog" className={styles.answers}>
        {/* First, so the keyboard starts at the answer that changes nothing. */}
        <button className="press workspace-action secondary">{texts.cancel}</button>
        <button
          type="button"
          className="press workspace-action"
          aria-disabled={isWaiting}
          onClick={({ currentTarget }) => onYes(currentTarget.closest("dialog"))}
        >
          {isWaiting ? texts.replacing : texts.replace}
        </button>
      </form>
    </dialog>
  );
}

import { useId, useState } from "react";
import { teacherTexts } from "../../../../../texts/teacher";
import { useNewCode } from "../_lib/use-new-code";
import { BigCode } from "./big-code";
import { openAtOnce } from "./open-at-once";
import styles from "./sharing.module.css";

const texts = teacherTexts.share;

type Props = {
  classId: number;
  address: string | null;
  code: string;
  isPublishing: boolean;
  onReplaced: (code: string) => void;
};

/** Shows the class how to open the plan, or stops a code that has spread too far. */
export function Sharing({ classId, address, code, isPublishing, onReplaced }: Props) {
  const [open, setOpen] = useState<"big code" | "question" | null>(null);
  const { attempt, replace } = useNewCode(classId, code, onReplaced);
  const close = () => setOpen(null);

  return (
    <div className={styles.sharing}>
      {attempt === "unknown" ? (
        <p className={styles.wrong}>{texts.uncertain}</p>
      ) : address === null ? (
        <p>{texts.noAddress}</p>
      ) : (
        <button
          type="button"
          className="press workspace-action secondary"
          onClick={() => setOpen("big code")}
        >
          {texts.show}
        </button>
      )}
      <button
        type="button"
        className={styles.quiet}
        aria-disabled={isPublishing}
        onClick={() => !isPublishing && setOpen("question")}
      >
        {texts.newCode}
      </button>
      {open === "big code" && address !== null && (
        <BigCode address={address} code={code} onClose={close} />
      )}
      {open === "question" && (
        <Question
          attempt={attempt}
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
  attempt: ReturnType<typeof useNewCode>["attempt"];
  onYes: (dialog: HTMLDialogElement | null) => void;
  onClose: () => void;
};

/** Asks first, because codes that are printed or written down stop working. */
function Question({ attempt, onYes, onClose }: QuestionProps) {
  const id = useId();
  const isWaiting = attempt === "on its way";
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
        {attempt === "refused" && texts.refused}
        {attempt === "unknown" && texts.noAnswer}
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

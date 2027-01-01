import { useState } from "react";
import { teacherTexts } from "../../../../../texts/teacher";
import { Question } from "../../../_components/question";
import type { NewCode } from "../_lib/use-new-code";
import { BigCode } from "./big-code";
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
  const { isWaiting, problem, isUncertain, forgetProblem } = newCode;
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
      {open === "question" && <NewCodeQuestion newCode={newCode} onClose={close} />}
    </div>
  );
}

/** Asks first, because codes that are printed or written down stop working. */
function NewCodeQuestion({ newCode, onClose }: { newCode: NewCode; onClose: () => void }) {
  const { isWaiting, problem, replace } = newCode;
  return (
    <Question
      title={texts.question}
      consequence={<p>{texts.consequence}</p>}
      problem={problem}
      no={texts.cancel}
      yes={isWaiting ? texts.replacing : texts.replace}
      isWaiting={isWaiting}
      onYes={async (dialog) => {
        if (await replace()) dialog?.close();
      }}
      onClose={onClose}
    />
  );
}

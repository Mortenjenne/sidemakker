import { useId, type ReactNode, type SyntheticEvent } from "react";
import { openAtOnce } from "../_lib/open-at-once";
import styles from "./question.module.css";

type Props = {
  title: string;
  /** What happens if the answer is yes. */
  consequence: ReactNode;
  problem: string | null;
  /** Something to fill in first. Without it the keyboard starts at the answer that changes nothing. */
  children?: ReactNode;
  no: string;
  yes: string;
  isWaiting: boolean;
  onYes: (dialog: HTMLDialogElement | null) => void;
  onClose: () => void;
};

/** Asks before something that can't be taken back. */
export function Question({ title, consequence, problem, children, ...answers }: Props) {
  const { no, yes, isWaiting, onYes, onClose } = answers;
  const id = useId();

  function submit(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    onYes(event.currentTarget.closest("dialog"));
  }

  return (
    <dialog
      ref={openAtOnce}
      role="alertdialog"
      className={styles.question}
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-text`}
      onClose={onClose}
    >
      <h2 id={`${id}-title`}>{title}</h2>
      <div id={`${id}-text`}>{consequence}</div>
      <form onSubmit={submit} autoComplete="off">
        {children}
        <p role="alert" className={styles.wrong}>
          {problem}
        </p>
        <div className={styles.answers}>
          <button
            type="button"
            className="press workspace-action secondary"
            onClick={({ currentTarget }) => currentTarget.closest("dialog")?.close()}
          >
            {no}
          </button>
          <button className="press workspace-action" aria-disabled={isWaiting}>
            {yes}
          </button>
        </div>
      </form>
    </dialog>
  );
}

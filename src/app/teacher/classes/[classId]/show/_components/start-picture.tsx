import { showTexts, texts } from "../../../../../../texts/show";
import type { Stage } from "../_lib/use-show";
import { Preparing } from "./preparing";
import styles from "./start-picture.module.css";

type Props = {
  name: string;
  stage: Stage;
  planner: string;
  onStart: () => void;
  onShowSeats: () => void;
};

const MESSAGES: Partial<Record<Stage, string>> = {
  "not ready": showTexts.notReady,
  "no answer": showTexts.noAnswer,
  failed: showTexts.failed,
};

/** What the class sees before the show: its name and a button, and nothing about who sits where. */
export function StartPicture({ name, stage, planner, onStart, onShowSeats }: Props) {
  const isGone = stage === "playing" || stage === "finished";
  const isPreparing = stage === "preparing";
  const message = MESSAGES[stage];
  return (
    <section className={styles.picture} data-gone={isGone || undefined} inert={isGone}>
      <p className="brand">{texts.name}</p>
      <div className={styles.middle}>
        <h1>{name}</h1>
        <p role="status" className={styles.message}>
          {message}
        </p>
        <div className={styles.buttons}>
          {stage === "not ready" ? (
            <a className={`press ${styles.start}`} href={planner}>
              {showTexts.openPlan}
            </a>
          ) : (
            <button
              className={`press ${styles.start}`}
              aria-disabled={isPreparing}
              onClick={() => !isPreparing && onStart()}
            >
              {isPreparing ? <Preparing /> : message ? showTexts.tryAgain : showTexts.start}
            </button>
          )}
          {stage === "failed" && (
            <button className={`press ${styles.other}`} onClick={onShowSeats}>
              {showTexts.showSeats}
            </button>
          )}
        </div>
      </div>
    </section>
  );
}

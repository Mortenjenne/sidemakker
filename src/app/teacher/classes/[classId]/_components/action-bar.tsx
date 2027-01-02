import { type Ref } from "react";
import { teacherTexts } from "../../../../../texts/teacher";
import { DeskIcon } from "../../../_components/desk-icon";
import type { Arranging } from "../_lib/use-arranging";
import styles from "./action-bar.module.css";

const texts = teacherTexts.moving;

type Props = {
  /** Where the keyboard goes when what it was on is gone. */
  ref: Ref<HTMLButtonElement>;
  isSeated: boolean;
  secondary: boolean;
  onSeatEveryone: () => void;
  arranging: Arranging;
  /** True if the chosen student has a seat to be taken off. */
  hasSeat: boolean;
  onDone: () => void;
};

/**
 * The main button, or what can be done with the student who is chosen. On a phone it stays at the
 * bottom, under the thumb.
 */
export function ActionBar(props: Props) {
  const { ref, isSeated, secondary, onSeatEveryone, arranging } = props;
  return (
    // "bar" has no style of its own. The browser tests find the button by it.
    <div className={`bar ${styles.bar}`}>
      {arranging.chosen === null ? (
        <button
          className={secondary ? "press workspace-action secondary" : "press workspace-action"}
          ref={ref}
          onClick={onSeatEveryone}
        >
          <DeskIcon name="shuffle" />
          {isSeated ? teacherTexts.again : teacherTexts.seat}
        </button>
      ) : (
        <ChosenStudent {...props} />
      )}
      {arranging.chosen === null && <p className={styles.hint}>{texts.how}</p>}
    </div>
  );
}

function ChosenStudent({ arranging, hasSeat, onDone }: Props) {
  const { chosen, nameOf, takeOff, toggleLock, cancel } = arranging;
  const isLocked = chosen !== null && arranging.isLocked(chosen);

  return (
    <div
      className={styles.chosen}
      data-about-chosen
      role="group"
      aria-label={texts.chosen(nameOf(chosen))}
    >
      <div className={styles.who}>
        <p>
          <strong>{nameOf(chosen)}</strong>
          <span>{texts.chooseSeat}</span>
        </p>
        {hasSeat && (
          <button className="press workspace-action secondary" onClick={toggleLock}>
            <DeskIcon name={isLocked ? "unlock" : "lock"} />
            <span>{isLocked ? texts.unlock : texts.lock}</span>
          </button>
        )}
      </div>
      {hasSeat && (
        <button
          className="press workspace-action secondary"
          onClick={() => {
            takeOff();
            onDone();
          }}
        >
          {texts.takeOff}
        </button>
      )}
      <button className={`press workspace-action secondary ${styles.cancel}`} onClick={cancel}>
        <DeskIcon name="close" />
        <span>{texts.cancel}</span>
      </button>
    </div>
  );
}

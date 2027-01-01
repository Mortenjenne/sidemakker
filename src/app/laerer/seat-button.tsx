import type { Ref } from "react";
import { teacherTexts } from "../../texts/teacher";
import { DeskIcon } from "./desk-icon";
import styles from "./seat-button.module.css";

type Props = { ref: Ref<HTMLButtonElement>; isSeated: boolean; onPress: () => void };

/** The main button. On a phone it stays at the bottom, under the thumb. */
export function SeatButton({ ref, isSeated, onPress }: Props) {
  return (
    // "bar" has no style of its own. The browser tests find the button by it.
    <div className={`bar ${styles.bar}`}>
      <button className="press" ref={ref} onClick={onPress}>
        <DeskIcon name="shuffle" />
        {isSeated ? teacherTexts.again : teacherTexts.seat}
      </button>
    </div>
  );
}

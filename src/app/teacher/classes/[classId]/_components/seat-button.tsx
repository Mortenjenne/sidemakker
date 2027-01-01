import type { Ref } from "react";
import { teacherTexts } from "../../../../../texts/teacher";
import { DeskIcon } from "../../../_components/desk-icon";
import styles from "./seat-button.module.css";

type Props = {
  ref: Ref<HTMLButtonElement>;
  isSeated: boolean;
  secondary: boolean;
  onPress: () => void;
};

/** The main button. On a phone it stays at the bottom, under the thumb. */
export function SeatButton({ ref, isSeated, secondary, onPress }: Props) {
  return (
    // "bar" has no style of its own. The browser tests find the button by it.
    <div className={`bar ${styles.bar}`}>
      <button
        className={secondary ? "press workspace-action secondary" : "press workspace-action"}
        ref={ref}
        onClick={onPress}
      >
        <DeskIcon name="shuffle" />
        {isSeated ? teacherTexts.again : teacherTexts.seat}
      </button>
    </div>
  );
}

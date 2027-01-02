import type { CSSProperties, Ref } from "react";
import type { ShowPlan } from "../../../../../../server/show";
import { showTexts } from "../../../../../../texts/show";
import { SeatDrawing } from "../../../../../_components/seat-drawing";
import styles from "./finished-plan.module.css";

type Props = {
  ref: Ref<HTMLDivElement>;
  name: string;
  plan: ShowPlan;
  /** It is there before it is seen, so that the film can end exactly where it is. */
  isShown: boolean;
  onAgain: () => void;
  onClose: () => void;
};

/** The same drawing as in the planner. It stays until the teacher chooses something. */
export function FinishedPlan({ ref, name, plan, isShown, onAgain, onClose }: Props) {
  const { room, tables } = plan;
  return (
    <section className={styles.plan} data-shown={isShown || undefined} inert={!isShown}>
      <h2>{name}</h2>
      <div
        ref={ref}
        className={styles.drawing}
        style={{ "--shape": room.width / room.depth } as CSSProperties}
      >
        <SeatDrawing room={room} tables={tables} />
      </div>
      <div className={styles.buttons}>
        <button className="press" onClick={onAgain}>
          {showTexts.again}
        </button>
        <button className={`press ${styles.close}`} onClick={onClose}>
          {showTexts.close}
        </button>
      </div>
    </section>
  );
}

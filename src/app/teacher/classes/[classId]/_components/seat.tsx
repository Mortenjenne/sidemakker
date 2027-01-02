import { teacherTexts } from "../../../../../texts/teacher";
import { NameOnTable } from "../../../../_components/seat-drawing";
import { mark } from "../_lib/mark";
import type { Arranging } from "../_lib/use-arranging";
import styles from "./seat.module.css";
import type { Seats } from "../../../../../server/planner";

type Props = {
  place: number;
  name: string | null;
  seats: Seats;
  arranging: Arranging;
  /** True for the one seat that Tab stops at. The arrow keys go to the others. */
  isStop: boolean;
  onStop: () => void;
};

/** One seat in the teacher's drawing, with the name of whoever sits there. */
export function Seat({ place, name, seats, arranging, isStop, onStop }: Props) {
  const { chosen, lifted, pressSeat, isLocked } = arranging;
  const student = seats[place] ?? undefined;
  const isLockedHere = student !== undefined && isLocked(student);
  const sitsHere = (other?: string | null) => student !== undefined && student === other;
  const isChosen = sitsHere(chosen);
  return (
    <button
      type="button"
      className={name ? "name" : "name nobody"}
      data-seat={place}
      data-steer
      data-student={student}
      data-chosen={mark(isChosen)}
      data-lifted={mark(sitsHere(lifted?.student))}
      data-target={mark(lifted?.over === place && student !== lifted.student)}
      aria-pressed={student ? isChosen : undefined}
      aria-label={name ? undefined : teacherTexts.moving.free}
      aria-description={isLockedHere ? teacherTexts.moving.locked : undefined}
      aria-disabled={mark(!student && chosen === null)}
      tabIndex={isStop ? 0 : -1}
      onFocus={onStop}
      onClick={() => pressSeat(place)}
    >
      {name && <NameOnTable name={name} />}
      {isLockedHere && <Padlock />}
    </button>
  );
}

/** On the chair, so the name keeps its space. Filled, because it is very small on a phone. */
const Padlock = () => (
  <svg className={styles.padlock} viewBox="0 0 12 14" aria-hidden="true" focusable="false">
    <path d="M3.25 6.5V4.25a2.75 2.75 0 0 1 5.5 0V6.5" />
    <rect x="1" y="6" width="10" height="7.5" rx="1.5" />
  </svg>
);

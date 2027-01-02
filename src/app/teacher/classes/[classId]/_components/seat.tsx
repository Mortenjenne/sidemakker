import { teacherTexts } from "../../../../../texts/teacher";
import { NameOnTable } from "../../../../_components/seat-drawing";
import type { Arranging } from "../_lib/use-arranging";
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

/** An attribute that is there or not. */
const mark = (isOn: boolean) => isOn || undefined;

/** One seat in the teacher's drawing, with the name of whoever sits there. */
export function Seat({ place, name, seats, arranging, isStop, onStop }: Props) {
  const { chosen, lifted, pressSeat } = arranging;
  const student = seats[place] ?? undefined;
  const isChosen = student !== undefined && student === chosen;
  return (
    <button
      type="button"
      className={name ? "name" : "name nobody"}
      data-seat={place}
      data-steer
      data-student={student}
      data-chosen={mark(isChosen)}
      data-lifted={mark(student !== undefined && student === lifted?.student)}
      data-target={mark(lifted?.over === place && student !== lifted.student)}
      aria-pressed={student ? isChosen : undefined}
      aria-label={name ? undefined : teacherTexts.moving.free}
      aria-disabled={mark(!student && chosen === null)}
      tabIndex={isStop ? 0 : -1}
      onFocus={onStop}
      onClick={() => pressSeat(place)}
    >
      {name && <NameOnTable name={name} />}
    </button>
  );
}

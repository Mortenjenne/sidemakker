import { useState } from "react";
import { followsRules, type Rules } from "../../../../../seating/pairs";
import type { PlannerData, Seats } from "../../../../../server/planner";
import { teacherTexts } from "../../../../../texts/teacher";
import { SeatDrawing } from "../../../../_components/seat-drawing";
import type { Arranging } from "../_lib/use-arranging";
import { useFits } from "../_lib/use-fits";
import { Metres } from "./metres";
import { RoomFigure } from "./room-figure";
import { Seat } from "./seat";

const texts = teacherTexts.moving;

export type TableWithNames = PlannerData["tables"][number] & {
  names: readonly [string | null, string | null];
};

type Props = {
  room: PlannerData["room"];
  tables: readonly TableWithNames[];
  seats: Seats;
  rules: Rules;
  arranging: Arranging;
  onUndo: (() => void) | null;
};

/** The room, where the teacher moves the students. */
export function PlanDrawing(props: Props) {
  const { room, tables, seats, rules, arranging, onUndo } = props;
  const { chosen, lifted } = arranging;
  const [visited, setVisited] = useState<number | null>(null);
  const [isWhole, setWhole] = useState(false);
  const { scroller, fits } = useFits(room, tables);
  const stop = visited ?? seats.findIndex((student) => student !== null || chosen !== null);
  const isBroken = !followsRules(seats, rules);

  return (
    <RoomFigure
      room={room}
      title={teacherTexts.title}
      isTitleHidden
      // It names nobody, because the class may be watching.
      line={isBroken ? teacherTexts.breaksRules : null}
      isWrong={isBroken}
      onUndo={onUndo}
      help={texts.steer}
      state={{
        "data-choosing": chosen !== null,
        "data-dragging": lifted !== null,
        "data-fits": fits,
        "data-whole": isWhole,
      }}
      button={!fits && <HowMuch isWhole={isWhole} onChange={setWhole} />}
    >
      <SeatDrawing
        {...{ room, tables, scroller }}
        seat={(place, name) => (
          <Seat
            key={place}
            {...{ place, name, seats, arranging }}
            isStop={place === stop}
            onStop={() => setVisited(place)}
          />
        )}
      >
        <Metres room={room} />
      </SeatDrawing>
    </RoomFigure>
  );
}

type HowMuchProps = { isWhole: boolean; onChange: (isWhole: boolean) => void };

/** Between the whole room, and names that are large enough to read. */
const HowMuch = ({ isWhole, onChange }: HowMuchProps) => (
  <button
    type="button"
    className="press workspace-action secondary"
    onClick={() => onChange(!isWhole)}
  >
    {isWhole ? texts.largerNames : texts.wholeRoom}
  </button>
);

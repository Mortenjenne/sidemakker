import { useState } from "react";
import { followsRules, type Rules } from "../../../../../seating/pairs";
import type { PlannerData, Seats } from "../../../../../server/planner";
import { teacherTexts } from "../../../../../texts/teacher";
import { SeatDrawing } from "../../../../_components/seat-drawing";
import type { Arranging } from "../_lib/use-arranging";
import { useFits } from "../_lib/use-fits";
import { RoomFigure } from "./room-figure";
import { Seat } from "./seat";

const texts = teacherTexts.moving;
const metres = new Intl.NumberFormat("da-DK", { maximumFractionDigits: 2 });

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
      // They share a place, so the room never moves on the screen. It names nobody, because the class
      // may be watching.
      line={isBroken ? teacherTexts.breaksRules : texts.scale(sizeOf(room))}
      isWrong={isBroken}
      onUndo={onUndo}
      help={texts.steer}
      state={{
        "data-choosing": chosen !== null,
        "data-dragging": lifted !== null,
        "data-fits": fits,
        "data-whole": isWhole,
      }}
      button={
        !fits && (
          <button
            type="button"
            className="press workspace-action secondary"
            onClick={() => setWhole(!isWhole)}
          >
            {isWhole ? texts.largerNames : texts.wholeRoom}
          </button>
        )
      }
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
      />
    </RoomFigure>
  );
}

const sizeOf = ({ width, depth }: PlannerData["room"]) =>
  `${metres.format(width / 100)} × ${metres.format(depth / 100)} m`;

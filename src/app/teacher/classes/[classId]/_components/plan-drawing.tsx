import { useState, type CSSProperties } from "react";
import { followsRules, type Rules } from "../../../../../seating/pairs";
import type { PlannerData, Seats } from "../../../../../server/planner";
import { teacherTexts } from "../../../../../texts/teacher";
import { SeatDrawing } from "../../../../_components/seat-drawing";
import { DeskIcon } from "../../../_components/desk-icon";
import { mark } from "../_lib/mark";
import type { Arranging } from "../_lib/use-arranging";
import { useFits } from "../_lib/use-fits";
import styles from "./plan-drawing.module.css";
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
  canUndo: boolean;
};

/** The room, where the teacher moves the students. */
export function PlanDrawing({ room, tables, seats, rules, arranging, canUndo }: Props) {
  const { chosen, lifted } = arranging;
  const [visited, setVisited] = useState<number | null>(null);
  const [isWhole, setWhole] = useState(false);
  const { scroller, fits } = useFits(room, tables);
  const stop = visited ?? seats.findIndex((student) => student !== null || chosen !== null);

  return (
    <figure className={styles.room}>
      <Caption
        room={room}
        isBroken={!followsRules(seats, rules)}
        onUndo={canUndo ? arranging.undo : null}
      />
      <div
        className={styles.sheet}
        style={measures(room)}
        role="group"
        aria-label={teacherTexts.title}
        aria-description={texts.steer}
        data-choosing={mark(chosen !== null)}
        data-dragging={mark(lifted !== null)}
        data-fits={mark(fits)}
        data-whole={mark(isWhole)}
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
      </div>
      {!fits && (
        <button
          type="button"
          className={`press workspace-action secondary ${styles.whole}`}
          onClick={() => setWhole(!isWhole)}
        >
          {isWhole ? texts.largerNames : texts.wholeRoom}
        </button>
      )}
    </figure>
  );
}

const measures = ({ width, depth }: PlannerData["room"]) =>
  ({
    "--shape": width / depth,
    "--metre-x": `${10_000 / width}%`,
    "--metre-y": `${10_000 / depth}%`,
  }) as CSSProperties;

type CaptionProps = {
  room: PlannerData["room"];
  isBroken: boolean;
  /** Null when there is nothing to take back. The button stays, so nothing moves. */
  onUndo: (() => void) | null;
};

function Caption({ room, isBroken, onUndo }: CaptionProps) {
  return (
    <figcaption className={styles.caption}>
      <div>
        <h2>{teacherTexts.title}</h2>
        <QuietLine room={room} isBroken={isBroken} />
      </div>
      <button
        type="button"
        className="press workspace-action secondary"
        aria-disabled={onUndo === null}
        aria-keyshortcuts="Control+Z Meta+Z"
        title={texts.undoKey}
        onClick={() => onUndo?.()}
      >
        <DeskIcon name="undo" />
        {texts.undo}
      </button>
    </figcaption>
  );
}

/**
 * How large the room is, or that a rule is broken. They share a place, so the room never moves on the
 * screen. It names nobody, because the class may be watching.
 */
function QuietLine({ room, isBroken }: { room: PlannerData["room"]; isBroken: boolean }) {
  const size = `${metres.format(room.width / 100)} × ${metres.format(room.depth / 100)} m`;
  return (
    <p aria-live="polite" className={isBroken ? styles.broken : undefined}>
      {isBroken ? teacherTexts.breaksRules : texts.scale(size)}
    </p>
  );
}

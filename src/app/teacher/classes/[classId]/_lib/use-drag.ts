import { useEffect, useEffectEvent, useRef, useState, type RefObject } from "react";
import { flushSync } from "react-dom";
import type { StudentId } from "../../../../../seating/pairs";
import { watchDrags } from "./dragging";

/** A student who is on their way through the air, and the seat they get if they are dropped now. */
export type Lifted = { student: StudentId; over: number | null };

type Work = {
  onLift: () => void;
  /** `putDown` takes the name out of the air, and belongs in the same picture as the move. */
  onDrop: (student: StudentId, seat: number | null, putDown: () => void) => void;
  onTap: (student: StudentId) => void;
};

/** Lets the names in an area be dragged. `flying` is the name that follows the pointer. */
export function useDrag(area: RefObject<HTMLElement | null>, work: Work) {
  const [lifted, setLifted] = useState<Lifted | null>(null);
  const flying = useRef<HTMLDivElement>(null);
  const stop = useRef(() => {});
  const putDown = () => setLifted(null);

  const onLift = useEffectEvent((student: StudentId) => {
    // The name has to be in the air before it can follow.
    flushSync(() => {
      work.onLift();
      setLifted({ student, over: null });
    });
    flying.current?.showPopover();
  });
  const onDrop = useEffectEvent((student: StudentId, seat: number | null) =>
    work.onDrop(student, seat, putDown),
  );
  const onTap = useEffectEvent((student: StudentId) => {
    flushSync(putDown);
    work.onTap(student);
  });

  useEffect(() => {
    const drags = watchDrags(area.current!, {
      onLift,
      onDrop,
      onTap,
      onOver: (over) => setLifted((before) => before && { ...before, over }),
      onFollow: (x, y, isTouch) => {
        if (!flying.current) return;
        flying.current.style.translate = `${x}px ${y}px`;
        flying.current.toggleAttribute("data-touch", isTouch);
      },
    });
    stop.current = drags.stop;
    return drags.end;
  }, [area]);

  return { lifted, flying, stopDrag: () => stop.current() };
}

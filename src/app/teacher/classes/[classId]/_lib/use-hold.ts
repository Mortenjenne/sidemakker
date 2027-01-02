import { useEffect, useRef, type KeyboardEvent, type PointerEvent } from "react";

/** How long a button is held before it goes on by itself, and then how often, in milliseconds. */
const PATIENCE = 350;
const PACE = 90;

/** For a button that goes on while it is held down. `work` answers false when there is no more to do. */
export function useHold(work: (isMore: boolean) => boolean) {
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  /** The click that follows a press is the same press. One without a press comes from a key. */
  const wasPressed = useRef(false);
  /** A key that is held down gives one click after another. */
  const isRepeated = useRef(false);
  /** What is chosen can change while the button is held. */
  const newest = useRef(work);
  useEffect(() => void (newest.current = work));
  const stop = () => clearTimeout(timer.current);
  useEffect(() => stop, []);

  function goOn(wait: number) {
    timer.current = setTimeout(() => newest.current(true) && goOn(PACE), wait);
  }

  return {
    onPointerDown: ({ button }: PointerEvent) => {
      if (button !== 0) return;
      stop();
      wasPressed.current = true;
      if (work(false)) goOn(PATIENCE);
    },
    onPointerUp: stop,
    onPointerLeave: stop,
    onPointerCancel: () => {
      stop();
      wasPressed.current = false;
    },
    onBlur: stop,
    onClick: () => {
      stop();
      if (!wasPressed.current) work(isRepeated.current);
      wasPressed.current = isRepeated.current = false;
    },
    onKeyDown: ({ repeat }: KeyboardEvent) => {
      wasPressed.current = false;
      isRepeated.current = repeat;
    },
    // A finger that rests opens a menu on some phones.
    onContextMenu: (event: { preventDefault: () => void }) => event.preventDefault(),
  };
}

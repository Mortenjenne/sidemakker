import { useEffect, useRef, type PointerEvent } from "react";

/** How long a button is held before it goes on by itself, and then how often, in milliseconds. */
const PATIENCE = 350;
const PACE = 90;

/** For a button that goes on while it is held down. `work` answers false when there is no more to do. */
export function useHold(work: (isMore: boolean) => boolean) {
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  /** The click that follows a press is the same press. One without a press comes from a key. */
  const wasPressed = useRef(false);
  const stop = () => clearTimeout(timer.current);
  useEffect(() => stop, []);

  function goOn(wait: number) {
    timer.current = setTimeout(() => work(true) && goOn(PACE), wait);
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
      if (!wasPressed.current) work(false);
      wasPressed.current = false;
    },
    onKeyDown: () => void (wasPressed.current = false),
    // A finger that rests opens a menu on some phones.
    onContextMenu: (event: { preventDefault: () => void }) => event.preventDefault(),
  };
}

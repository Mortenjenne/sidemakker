import { useRef } from "react";
import { fillScreen } from "./full-screen";

/** One thing at a time: what was started before, or given up, finds out that it isn't its turn any more. */
export function useTurns(onFailed: () => void) {
  const turn = useRef(0);

  /** Does the work, and tells if this computer can't do it. */
  function attempt(work: (isMyTurn: () => boolean) => Promise<void>) {
    const mine = ++turn.current;
    const isMyTurn = () => mine === turn.current;
    // At once, because the browser only allows it right after a press.
    fillScreen();
    work(isMyTurn).catch((error: unknown) => {
      console.error(error);
      if (isMyTurn()) onFailed();
    });
  }

  return { attempt, giveUp: () => void turn.current++ };
}

import { useEffect, useRef, useState } from "react";
import type { Room, Standing } from "../../../../../room/room";
import { COMPUTER, readableWidth } from "../../../../_lib/readable-width";

/** Whether the room fits where it is drawn, or has to scroll sideways for the names to be readable. */
export function useFits(room: Room, tables: readonly Standing[]) {
  const scroller = useRef<HTMLDivElement>(null);
  const [fits, setFits] = useState(true);
  const readable = readableWidth(room, tables);
  const readableLarge = readableWidth(room, tables, "computer") ?? 0;

  useEffect(() => {
    if (readable === null) return setFits(true);
    const look = () => {
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
      // The width is told in whole pixels.
      const width = (scroller.current!.clientWidth + 1) / rem;
      // A phone that is held sideways is wide, and still a phone.
      const isPhone = width < COMPUTER || window.innerHeight < COMPUTER * rem;
      setFits(width >= (isPhone ? readable : readableLarge));
    };
    const watching = new ResizeObserver(look);
    watching.observe(scroller.current!);
    return () => watching.disconnect();
  }, [readable, readableLarge]);

  return { scroller, fits };
}

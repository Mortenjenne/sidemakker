import { useEffect, useRef, useState } from "react";
import type { Room, Spot } from "../../../../../room/room";
import { readableWidth } from "../../../../_lib/readable-width";

/** Whether the room fits where it is drawn, or has to scroll sideways for the names to be readable. */
export function useFits(room: Room, tables: readonly Spot[]) {
  const scroller = useRef<HTMLDivElement>(null);
  const [fits, setFits] = useState(true);
  const readable = readableWidth(room, tables);

  useEffect(() => {
    if (readable === null) return setFits(true);
    const look = () => {
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
      // The width is told in whole pixels.
      setFits(scroller.current!.clientWidth + 1 >= readable * rem);
    };
    const watching = new ResizeObserver(look);
    watching.observe(scroller.current!);
    return () => watching.disconnect();
  }, [readable]);

  return { scroller, fits };
}

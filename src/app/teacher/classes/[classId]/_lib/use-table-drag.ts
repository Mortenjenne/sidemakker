import { useEffect, useEffectEvent, useRef, useState, type RefObject } from "react";
import { flushSync } from "react-dom";
import { dropSpot, heldSpot, isSameSpot, tablesBeside } from "../../../../../room/moving";
import type { Room, Spot } from "../../../../../room/room";
import { watchDrags } from "./dragging";

type Work = {
  /** How the tables stand right now. */
  now: () => readonly Spot[];
  /**
   * `to` is a free spot, or null if the table goes back. `putDown` belongs in the same
   * picture as the move.
   */
  onDrop: (table: number, to: Spot | null, putDown: () => void) => void;
  onTap: (table: number) => void;
};

/** The table in the air, how far from its middle it is held, and where it would land. */
type Held = { table: number; element: HTMLElement; grip: Spot | null; landing: Spot | null };

/** Lets the tables be dragged. `landing` is where the one in the air would stand if it was dropped. */
export function useTableDrag(area: RefObject<HTMLElement | null>, room: Room, work: Work) {
  const [lifted, setLifted] = useState<{ table: number; landing: Spot | null } | null>(null);
  const held = useRef<Held>(null);
  const stop = useRef(() => {});

  function putDown() {
    held.current?.element.style.removeProperty("translate");
    held.current?.element.removeAttribute("data-snapped");
    held.current = null;
    setLifted(null);
  }

  const onLift = useEffectEvent((id: string) => {
    const element = area.current!.querySelector<HTMLElement>(`[data-table="${id}"]`)!;
    held.current = { table: Number(id), element, grip: null, landing: null };
    flushSync(() => setLifted({ table: Number(id), landing: null }));
  });

  const onFollow = useEffectEvent((x: number, y: number) => {
    if (!held.current) return;
    const { table } = held.current;
    const stands = work.now()[table - 1]!;
    const { at, scale } = heldAt(held.current, stands, room, x, y);
    const landing = dropSpot(work.now(), table, at, room);
    held.current.landing = landing;
    show(held.current, work.now(), at, scale);
    setLifted((before) =>
      before?.landing && landing && isSameSpot(before.landing, landing)
        ? before
        : { table, landing },
    );
  });

  const onDrop = useEffectEvent((id: string, isDropped: true | null) =>
    work.onDrop(Number(id), isDropped && (held.current?.landing ?? null), putDown),
  );
  const onTap = useEffectEvent((id: string) => {
    flushSync(putDown);
    work.onTap(Number(id));
  });

  useEffect(() => {
    // Anywhere will do, because the table finds a free spot by itself.
    const drags = watchDrags<true>(area.current!, "table", {
      overAt: () => true,
      onLift,
      onFollow,
      onDrop,
      onTap,
    });
    stop.current = drags.stop;
    return drags.end;
  }, [area]);

  return { lifted, stopDrag: () => stop.current() };
}

/** The spot in the room that the table is held above. */
function heldAt(held: Held, stands: Spot, room: Room, x: number, y: number) {
  const { point, scale } = pointIn(held.element.closest<HTMLElement>(".walls")!, room, x, y);
  held.grip ??= { x: point.x - stands.x, y: point.y - stands.y };
  return { at: { x: point.x - held.grip.x, y: point.y - held.grip.y }, scale };
}

/** Keeps the table under the pointer, or where it is pulled to. Without React, so it keeps up. */
function show({ element, table, landing }: Held, tables: readonly Spot[], at: Spot, scale: number) {
  const pulledTo = heldSpot(tables, table, at, landing);
  const { x, y } = pulledTo ?? at;
  const stands = tables[table - 1]!;
  element.style.translate = `${(x - stands.x) * scale}px ${(y - stands.y) * scale}px`;
  const isTogether = pulledTo !== null && tablesBeside(tables, table, pulledTo).length > 0;
  // A tiny tick in the finger, on the phones that can.
  if (isTogether && !element.hasAttribute("data-snapped")) navigator.vibrate?.(8);
  element.toggleAttribute("data-snapped", isTogether);
}

/** A point on the screen as a place in the room, and how many pixels a centimetre is. */
function pointIn(walls: HTMLElement, room: Room, x: number, y: number) {
  const { left, top } = walls.getBoundingClientRect();
  const scale = walls.clientWidth / room.width;
  const point = {
    x: (x - left - walls.clientLeft) / scale,
    y: (y - top - walls.clientTop) / scale,
  };
  return { point, scale };
}

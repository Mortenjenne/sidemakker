import type { KeyboardEvent } from "react";

type Point = { x: number; y: number };

export const ARROWS = {
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
};

/** The place that is next in a direction, or the same one if there is none. */
export function nextTowards(places: readonly Point[], from: number, towards: Point): number {
  const here = places[from]!;
  let best = from;
  let shortest = Infinity;
  places.forEach(({ x, y }, i) => {
    const ahead = (x - here.x) * towards.x + (y - here.y) * towards.y;
    const aside = Math.abs((x - here.x) * towards.y) + Math.abs((y - here.y) * towards.x);
    // Straight ahead is better than close by, or the arrows would seem to jump sideways.
    const distance = ahead + 2 * aside;
    if (ahead > 1 && distance < shortest) [best, shortest] = [i, distance];
  });
  return best;
}

/** The arrow that was pressed. With another key it belongs to the browser, such as Alt and left. */
export function arrowIn(event: KeyboardEvent): keyof typeof ARROWS | null {
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return null;
  return Object.hasOwn(ARROWS, event.key) ? (event.key as keyof typeof ARROWS) : null;
}

/** Lets the arrow keys go between the seats and the names, so Tab doesn't have to pass all of them. */
export function steer(event: KeyboardEvent<HTMLElement>) {
  const arrow = arrowIn(event);
  if (!arrow) return;
  const all = [...document.querySelectorAll<HTMLElement>("[data-steer]")];
  const from = all.findIndex((place) => place === event.target);
  if (from < 0) return;
  event.preventDefault();
  const middles = all.map((place) => {
    const { left, top, width, height } = place.getBoundingClientRect();
    return { x: left + width / 2, y: top + height / 2 };
  });
  all[nextTowards(middles, from, ARROWS[arrow])]!.focus();
}

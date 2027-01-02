import { flushSync } from "react-dom";

/** Quick to start and slow to land, like a sheet that slides on a phone. */
const EASE = "cubic-bezier(0.32, 0.72, 0, 1)";

/** The front tables first, each a little closer to the one before, so it looks like one wave. */
export const EVERYONE = { duration: 520, delay: 22 };
/** One or two names, moved by hand. */
export const BY_HAND = { duration: 260, delay: 0 };

/**
 * Every name is on the page once: on a table, or on the list of those who are waiting. One that is
 * dragged is there twice, and the one in the air comes last, so that is where it glides from.
 */
const names = () => [...document.querySelectorAll<HTMLElement>(".name b, [data-glides]")];

/**
 * Lets every name, or the `things` given, glide from where it is on the screen right now to where it
 * belongs after the change. "Right now" is also the middle of another glide, so pressing again never
 * makes a jump.
 */
export function glide(change: () => void, pace = EVERYONE, things = names) {
  const before = new Map(things().map((name) => [name.textContent, name.getBoundingClientRect()]));
  flushSync(change);

  const moved = things();
  for (const name of moved) for (const movement of name.getAnimations()) movement.cancel();
  // Everything is measured before anything moves, so the browser only has to work it out once.
  const after = moved.map((name) => name.getBoundingClientRect());
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  moved.forEach((name, i) => {
    const from = before.get(name.textContent);
    const to = after[i]!;
    if (!from || isSamePlace(from, to)) return;
    move(name, from, to, { ...pace, delay: pace.delay * Math.sqrt(i) }, calm);
  });
}

const tables = () => [...document.querySelectorAll<HTMLElement>("[data-table]")];

/** The same for the tables, each known by the number on it. */
export function glideTables(change: () => void) {
  // An arrow that is held down would make the table blink with every step.
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) flushSync(change);
  else glide(change, BY_HAND, tables);
}

const isSamePlace = (one: DOMRect, other: DOMRect) =>
  Math.hypot(one.left - other.left, one.top - other.top) < 0.5 &&
  Math.abs(one.height - other.height) < 0.5;

function move(name: HTMLElement, from: DOMRect, to: DOMRect, pace: typeof EVERYONE, calm: boolean) {
  if (calm) {
    name.animate({ opacity: [0, 1] }, { duration: 200, easing: "ease" });
    return;
  }
  const start = `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${from.height / to.height})`;
  name.animate(
    { transform: [start, "none"], transformOrigin: ["0 0", "0 0"] },
    { ...pace, easing: EASE, fill: "backwards" },
  );
}

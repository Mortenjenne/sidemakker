import { flushSync } from "react-dom";

/** Quick to start and slow to land, like a sheet that slides on a phone. */
const EASE = "cubic-bezier(0.32, 0.72, 0, 1)";

/** Every name is on the page once: on a table, or on the list of those who are waiting. */
const names = () => [...document.querySelectorAll<HTMLElement>(".name b, [data-glides]")];

/**
 * Lets every name glide from where it is on the screen right now to where it belongs after the
 * change. "Right now" is also the middle of another glide, so pressing again never makes a jump.
 */
export function glide(change: () => void) {
  const before = new Map(names().map((name) => [name.textContent, name.getBoundingClientRect()]));
  flushSync(change);

  const moved = names();
  for (const name of moved) for (const movement of name.getAnimations()) movement.cancel();
  // Everything is measured before anything moves, so the browser only has to work it out once.
  const after = moved.map((name) => name.getBoundingClientRect());
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  moved.forEach((name, i) => {
    const from = before.get(name.textContent);
    if (from) move(name, from, after[i]!, i, calm);
  });
}

function move(name: HTMLElement, from: DOMRect, to: DOMRect, place: number, calm: boolean) {
  if (calm) {
    name.animate({ opacity: [0, 1] }, { duration: 200, easing: "ease" });
    return;
  }
  const start = `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${from.height / to.height})`;
  name.animate(
    { transform: [start, "none"], transformOrigin: ["0 0", "0 0"] },
    // The front tables first, each a little closer to the one before, so it looks like one wave.
    { duration: 520, delay: 22 * Math.sqrt(place), easing: EASE, fill: "backwards" },
  );
}

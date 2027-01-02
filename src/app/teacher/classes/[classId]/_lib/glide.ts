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
 * Lets every name glide from where it is on the screen right now to where it belongs after the change.
 * "Right now" is also the middle of another glide, so pressing again never makes a jump.
 */
export function glide(change: () => void, pace = EVERYONE) {
  const before = new Map(names().map((name) => [name.textContent, lookOf(name)]));
  flushSync(change);

  const moved = names();
  for (const name of moved) for (const movement of name.getAnimations()) movement.cancel();
  // Everything is measured before anything moves, so the browser only has to work it out once.
  const after = moved.map(lookOf);
  const calm = isCalm();
  moved.forEach((name, i) => {
    const from = before.get(name.textContent);
    const to = after[i]!;
    if (!from || isSamePlace(from, to)) return;
    move(name, from, to, { ...pace, delay: pace.delay * Math.sqrt(i) }, calm);
  });
}

const tables = () => [...document.querySelectorAll<HTMLElement>("[data-table-key]")];

/** Where a table is on the screen right now, and how it is turned. */
const stanceOf = (table: HTMLElement) => ({
  ...middleOf(table.getBoundingClientRect()),
  angle: parseFloat(getComputedStyle(table).getPropertyValue("--angle")) || 0,
});

/** The same for the tables, each known by the number on it. They turn as well. */
export function glideTables(change: () => void) {
  // An arrow that is held down would make the table blink with every step.
  if (isCalm()) return flushSync(change);
  const before = new Map(tables().map((table) => [table.dataset["tableKey"], stanceOf(table)]));
  flushSync(change);

  const moved = tables();
  for (const table of moved) for (const movement of table.getAnimations()) movement.cancel();
  const after = moved.map(stanceOf);
  moved.forEach((table, i) => {
    const from = before.get(table.dataset["tableKey"]);
    const to = after[i]!;
    if (!from) return;
    const turn = shortestTurn(from.angle, to.angle);
    if (Math.hypot(from.x - to.x, from.y - to.y) < 0.5 && turn === 0) return;
    table.animate(
      {
        translate: [`${from.x - to.x}px ${from.y - to.y}px`, "0px 0px"],
        "--angle": [`${to.angle - turn}deg`, `${to.angle}deg`],
      },
      { ...BY_HAND, easing: EASE, fill: "backwards" },
    );
  });
}

/** From one angle to another without going the long way around: 315 to 0 is 45 degrees. */
const shortestTurn = (from: number, to: number) => ((((to - from + 180) % 360) + 360) % 360) - 180;

const isCalm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const middleOf = ({ left, top, width, height }: DOMRect) => ({
  x: left + width / 2,
  y: top + height / 2,
});

type Look = { x: number; y: number; size: number };

/** Where the middle of a name is right now, and how large its letters look. It may have two lines. */
function lookOf(name: HTMLElement): Look {
  const box = name.getBoundingClientRect();
  const scale = box.height / (name.offsetHeight || 1);
  return { ...middleOf(box), size: parseFloat(getComputedStyle(name).fontSize) * scale };
}

const isSamePlace = (one: Look, other: Look) =>
  Math.hypot(one.x - other.x, one.y - other.y) < 0.5 && Math.abs(one.size - other.size) < 0.5;

function move(name: HTMLElement, from: Look, to: Look, pace: typeof EVERYONE, calm: boolean) {
  if (calm) {
    name.animate({ opacity: [0, 1] }, { duration: 200, easing: "ease" });
    return;
  }
  // From middle to middle, because that is what a name on a turned table is turned back around.
  const back = `translate(${from.x - to.x}px, ${from.y - to.y}px) scale(${from.size / to.size})`;
  name.animate({ transform: [back, "none"] }, { ...pace, easing: EASE, fill: "backwards" });
}

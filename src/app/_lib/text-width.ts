const NARROW = /[ijlftrI' .-]/;
const WIDE = /[mwMW]/;
const CAPITAL = /\p{Lu}/u;

function letterWidth(letter: string): number {
  if (WIDE.test(letter)) return 0.92;
  if (NARROW.test(letter)) return 0.37;
  return CAPITAL.test(letter) ? 0.76 : 0.59;
}

/**
 * Roughly how wide a name is, in multiples of the letter size, and rather too much than too little.
 * It lets the server choose a size that fits, because the student page can't measure anything.
 */
export function textWidth(name: string): number {
  return Array.from(name, letterWidth).reduce((sum, width) => sum + width, 0);
}

/** How wide a name is on two lines, broken at a space or after a hyphen, where it is narrowest. */
export function widthOnTwoLines(name: string): number {
  const breaks = [...name.matchAll(/ |(?<=-)/g)].map(({ index }) =>
    Math.max(textWidth(name.slice(0, index)), textWidth(name.slice(index).trim())),
  );
  return Math.min(textWidth(name), ...breaks);
}

import { COMPUTER } from "../_lib/readable-width";

/** As text, because the student page is sent without any files of its own. */
export const seatDrawingStyles = /* CSS */ `
.drawing-space,
.drawing {
  container-type: inline-size;
}
/* Where the tables stand close, the names need more space than a phone has. */
@container (width < 52rem) {
  .crowded > .sideways {
    /* Space for the shadow, which would be cut off where it scrolls. */
    margin-bottom: -66px;
    padding-bottom: 66px;
    overflow: auto hidden;
    overscroll-behavior-x: contain;
  }
  .crowded .drawing {
    min-width: var(--readable);
  }
}
/* Not on a phone that is held sideways. */
@media (min-height: ${COMPUTER}rem) {
  @container (${COMPUTER}rem <= width < 52rem) {
    .crowded .drawing {
      min-width: var(--readable-large);
    }
  }
}
.board {
  width: 44%;
  margin: 0 auto;
  border-radius: 7px 7px 0 0;
  background: var(--ink);
  color: #fff;
  font-size: 0.75rem;
  font-weight: 550;
  line-height: 1.75;
  letter-spacing: 0.03em;
  text-align: center;
}
/* Placed without a transform, so that only a turned table gets a layer of its own. */
.desk {
  /* True to the room, measured between the walls. Only larger where a name couldn't be read. */
  --smallest: max(5.5rem, var(--readable-table));
  --true: calc((100cqw - 2 * var(--thick)) * var(--life-size));
  --width: max(var(--true), min(var(--true) * var(--grow), var(--smallest)));
  position: absolute;
  left: calc(var(--x) - var(--width) / 2);
  top: calc(var(--y) - var(--width) * 0.4375);
  width: var(--width);
}
@container (min-width: 30rem) {
  .desk {
    --smallest: max(5rem, var(--readable-table));
  }
}
.top {
  position: relative;
  display: grid;
  aspect-ratio: 2;
  /* Seen only when the computer uses its own few colours. */
  outline: 1px solid transparent;
  border-radius: 6px;
  background: var(--tabletop);
  box-shadow: var(--lifted);
}
.name {
  display: grid;
  align-items: center;
  /* As wide as what is written, because a name glides from its middle. */
  justify-items: start;
  padding: 0 5%;
  line-height: 1.1;
}
.name + .name {
  justify-items: end;
}
.name b {
  position: relative;
  z-index: 1;
  font-size: min(var(--largest-name, 1.25rem), var(--width) * 0.19, var(--width) * 0.9 / max(var(--letters), 1));
  font-weight: 600;
  letter-spacing: -0.02em;
  white-space: nowrap;
}
/* The chairs. A free one is only an outline. */
.name::after {
  content: "";
  forced-color-adjust: none;
  position: absolute;
  top: calc(100% + 5px);
  left: 9%;
  width: 26%;
  height: 25%;
  border-radius: 3px 3px 7px 7px;
  background: var(--brand);
  box-shadow:
    inset 0 1px 0 rgb(255 255 255 / 45%),
    inset 0 -1.5px 0 rgb(0 0 0 / 14%),
    2px 5px 7px -2px rgb(20 28 40 / 34%);
}
.name + .name::after {
  left: auto;
  right: 9%;
}
.nobody::after {
  background: none;
  box-shadow: inset 0 0 0 1.5px rgb(16 17 20 / 48%);
}
.number {
  display: block;
  padding-top: 3px;
  color: var(--quiet);
  font-size: 0.75rem;
  font-variant-numeric: tabular-nums;
  font-weight: 600;
  line-height: 1.5;
  text-align: center;
}
/* Turned around the middle of the table and its chairs. What is written stays level. */
.turned {
  /* The light still comes from the left. */
  --right: cos(var(--angle));
  --down: sin(var(--angle));
  --lifted:
    calc(2px * var(--down)) calc(2px * var(--right)) 0 var(--table-edge),
    calc(1px * var(--right) + 4px * var(--down)) calc(4px * var(--right) - 1px * var(--down)) 4px rgb(20 28 40 / 10%),
    calc(6px * var(--right) + 13px * var(--down)) calc(13px * var(--right) - 6px * var(--down)) 22px -6px rgb(20 28 40 / 26%);
  rotate: var(--angle);
  transform-origin: 50% calc(var(--width) * 0.4375);
}
.turned :is(.name b, .number) {
  rotate: calc(-1 * var(--angle));
}
.turned .number {
  width: max-content;
  margin: 0 auto;
}
/* Each name over the middle of its own half, which is as deep as it is wide. */
.aside .top {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}
.aside .name.name {
  /* Or a name that is wider than its half would start at the edge, and not be in the middle. */
  grid-template-columns: minmax(0, 1fr);
  justify-items: center;
  padding: 0;
}
.aside.aside b {
  width: max-content;
  max-width: calc(var(--width) * var(--share));
  font-size: min(var(--largest-name, 1.25rem), var(--width) * 0.15, var(--width) * var(--share) / max(var(--letters-on-two), 1));
  line-height: 1.1;
  text-align: center;
  white-space: normal;
}
`;

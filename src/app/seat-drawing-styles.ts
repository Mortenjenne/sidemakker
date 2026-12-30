/** As text, because the student page is sent without any files of its own. */
export const seatDrawingStyles = /* CSS */ `
.drawing {
  container-type: inline-size;
}
.board {
  width: 44%;
  margin: 0 auto;
  border-radius: 5px 5px 0 0;
  background: #24433b;
  box-shadow: inset 0 1px 0 rgb(255 255 255 / 16%);
  color: #e6efe9;
  font-size: 0.75rem;
  font-weight: 550;
  line-height: 1.75;
  letter-spacing: 0.03em;
  text-align: center;
}
.walls {
  position: relative;
  border: 6px solid var(--ink);
  border-radius: 3px;
  background: var(--floor);
  box-shadow: 8px 18px 40px -18px rgb(70 48 18 / 35%);
}
/* Placed without a transform, so that nothing in the room gets a layer of its own. */
.desk {
  --width: max(
    var(--life-size) * 1cqw,
    min(var(--life-size) * var(--grow) * 1cqw, 8.75rem)
  );
  position: absolute;
  left: calc(var(--x) - var(--width) / 2);
  top: calc(var(--y) - var(--width) * 0.4375);
  width: var(--width);
}
.top {
  position: relative;
  display: grid;
  aspect-ratio: 2;
  border-radius: 5px;
  background: var(--birch);
  box-shadow: var(--on-floor);
}
.name {
  display: grid;
  align-items: center;
  padding: 0 5%;
  line-height: 1.1;
}
.name + .name {
  justify-items: end;
}
.name b {
  position: relative;
  z-index: 1;
  font-size: min(1.125rem, var(--width) * 0.19, var(--width) * 0.9 / max(var(--letters), 1));
  font-weight: 650;
  letter-spacing: -0.012em;
  white-space: nowrap;
}
/* The chairs. A free one is only an outline. */
.name::after {
  content: "";
  position: absolute;
  top: calc(100% + 3px);
  left: 9%;
  width: 26%;
  height: 25%;
  border-radius: 3px 3px 7px 7px;
  background: var(--petrol);
  box-shadow:
    inset 0 1px 0 rgb(255 255 255 / 22%),
    2px 4px 6px -2px rgb(28 37 41 / 32%);
}
.name + .name::after {
  left: auto;
  right: 9%;
}
.nobody::after {
  background: none;
  box-shadow: inset 0 0 0 1.5px var(--line);
}
.number {
  display: block;
  padding-top: 1px;
  color: var(--quiet);
  font-size: 0.75rem;
  font-variant-numeric: tabular-nums;
  font-weight: 650;
  line-height: 1.5;
  text-align: center;
}
`;

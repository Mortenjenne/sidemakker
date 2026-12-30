/** As text, because the student page is sent without any files of its own. */
export const seatDrawingStyles = /* CSS */ `
.drawing {
  container-type: inline-size;
}
.board {
  width: 46%;
  margin: 0 auto;
  border: 1.5px solid var(--ink);
  border-bottom: 0;
  color: var(--quiet);
  font-size: 0.8125rem;
  line-height: 1.7;
  text-align: center;
}
.walls {
  position: relative;
  border: 1.5px solid var(--ink);
  outline: 1.5px solid var(--ink);
  outline-offset: 4px;
  background:
    linear-gradient(to right, rgb(29 42 53 / 5%) 1px, transparent 1px) 0 0 / 12.5% 100%,
    linear-gradient(rgb(29 42 53 / 5%) 1px, transparent 1px) 0 0 / 100% 12.5%;
}
.desk {
  --width: max(
    var(--life-size) * 1cqw,
    min(var(--life-size) * var(--grow) * 1cqw, 8.75rem)
  );
  position: absolute;
  width: var(--width);
  aspect-ratio: 120 / 105;
  translate: -50% -50%;
}
.top {
  position: relative;
  display: grid;
  aspect-ratio: 2;
  border: 1.5px solid var(--ink);
  background: var(--table);
}
.name {
  display: grid;
  align-items: center;
  padding: 0 4%;
  line-height: 1.1;
}
.name + .name {
  justify-items: end;
}
.name b {
  font-size: min(1.125rem, var(--width) * 0.19, var(--width) * 0.92 / max(var(--letters), 1));
  font-weight: 600;
  white-space: nowrap;
}
.name::after {
  content: "";
  position: absolute;
  top: calc(100% + 3px);
  left: 9%;
  width: 25%;
  height: 26%;
  border: 1.5px solid var(--ink);
  border-radius: 3px 3px 30% 30%;
}
.name + .name::after {
  left: auto;
  right: 9%;
}
.nobody::after {
  border: 1.5px dashed var(--faint);
}
.number {
  display: block;
  color: var(--red);
  font-size: 0.75rem;
  font-weight: 700;
  line-height: 1.5;
  text-align: center;
}
`;

/** A whole page as a classroom: see room.tsx. As text, because the student page uses it as well. */
export const roomStyles = /* CSS */ `
.page {
  --edge: clamp(12px, 3vmin, 32px);
  display: grid;
  min-height: 100dvh;
  padding: max(var(--edge), env(safe-area-inset-top)) max(var(--edge), env(safe-area-inset-right))
    max(var(--edge), env(safe-area-inset-bottom)) max(var(--edge), env(safe-area-inset-left));
}
.room {
  display: grid;
  grid-template-rows: auto 1fr auto;
  grid-template-columns: minmax(0, 1fr);
  min-width: 0;
}
/* These stand on the floor, so they lie above the daylight. */
.room > .brand,
.room > .middle,
.room > .class-mates {
  position: relative;
}
.room > .brand {
  justify-self: start;
  padding: 20px 22px;
}
.middle {
  align-self: center;
  justify-self: center;
  width: min(100%, 680px);
  padding: 16px 20px 36px;
}
.middle h1 {
  margin-bottom: 58px;
  font-size: clamp(2.3rem, 1rem + 5.6vw, 4.75rem);
}
.middle h1:has(+ p) {
  margin-bottom: 16px;
}
.middle > p {
  max-width: 34ch;
  color: var(--quiet);
}
.middle > .press {
  margin-top: 28px;
}
/* The rest of the class along the wall. Those who don't fit in the row are cut off. */
.class-mates {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  height: 88px;
  margin: 0 124px 0 26px;
  /* The next rows are cut off by the wall, and must not make the page longer. */
  overflow-x: visible;
  overflow-y: clip;
}
.class-mates i {
  position: relative;
  width: 124px;
  height: 100px;
  margin: 26px 26px 200px 0;
  border-radius: 9px;
  background: var(--tabletop);
  box-shadow: var(--lifted);
}
.class-mates i::before,
.class-mates i::after {
  content: "";
  position: absolute;
  bottom: calc(100% + 5px);
  left: 14px;
  width: 34px;
  height: 14px;
  border-radius: 6px 6px 3px 3px;
  background: var(--brand);
  box-shadow:
    inset 0 1px 0 rgb(255 255 255 / 45%),
    3px 6px 8px -3px rgb(20 28 40 / 40%);
}
.class-mates i::after {
  right: 14px;
  left: auto;
}
.door {
  position: absolute;
  right: 22px;
  bottom: calc(-1 * var(--thick));
  width: 84px;
  overflow: visible;
  fill: none;
}
.door .opening {
  stroke: var(--page);
  stroke-width: 10;
}
.door .swing {
  stroke: rgb(20 28 40 / 28%);
  stroke-width: 1.4;
  stroke-dasharray: 2 5;
  stroke-linecap: round;
}
.door .leaf {
  stroke: var(--wall);
  stroke-width: 4;
  filter: drop-shadow(3px 3px 3px rgb(20 28 40 / 32%));
}
`;

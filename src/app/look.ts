/**
 * The colours, letters and movements that every page shares. As text, so the student page needs no
 * files. Daylight comes from the left, so every shadow falls to the right and down.
 */
export const look = /* CSS */ `
:root {
  /* The company colours. Everything else is neutral. */
  --brand: #ffd400;
  --ink: #101114;
  --button-over: #2b2d33;
  --button-down: #474a53;
  --button-asleep: #e3e5e8;

  --page: #f4f5f6;
  --floor: #e9ebed;
  --sun: #fbfcfc;
  --wall: #ffffff;
  --glass: #bcd3de;
  --quiet: #5d626b;
  --line: rgb(16 17 20 / 11%);
  --tabletop: linear-gradient(115deg, #ffffff, #f3f4f5);
  --table-edge: #cfd3d7;
  --wrong: #c4141f;

  --lifted:
    inset 0 1px 0 #fff, 0 2px 0 var(--table-edge), 1px 4px 4px rgb(20 28 40 / 10%),
    6px 13px 22px -6px rgb(20 28 40 / 26%);
  /* Corners, distances and small letters. Use these before you write a new number. */
  --corner-small: 11px;
  --corner: 14px;
  --corner-large: 20px;
  --space-s: 8px;
  --space-m: 16px;
  --text-small: 0.8125rem;
  --text-note: 0.9375rem;
  --ease-out: cubic-bezier(0.23, 1, 0.32, 1);
  color-scheme: light;
}
* {
  box-sizing: border-box;
  margin: 0;
}
html {
  -webkit-text-size-adjust: 100%;
}
body {
  background: var(--page);
  color: var(--ink);
  font: 1.0625rem/1.5 -apple-system, BlinkMacSystemFont, "Segoe UI Variable Text", "Segoe UI", Roboto,
    sans-serif;
  -webkit-font-smoothing: antialiased;
}
h1 {
  font-weight: 600;
  line-height: 1.05;
  letter-spacing: -0.04em;
  text-wrap: balance;
}
a,
button {
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
}
:focus-visible {
  outline: 3px solid var(--ink);
  outline-offset: 3px;
}
/* The name and the mark: two seats side by side, and one of them is yours. */
.brand {
  display: inline-flex;
  gap: 9px;
  align-items: center;
  color: var(--ink);
  font-size: 1.0625rem;
  font-weight: 600;
  letter-spacing: -0.025em;
}
.brand::before {
  content: "";
  forced-color-adjust: none;
  width: 27px;
  height: 12px;
  background:
    linear-gradient(var(--brand), var(--brand)) 0 0 / 12px 12px no-repeat,
    linear-gradient(var(--ink), var(--ink)) 100% 0 / 12px 12px no-repeat;
  clip-path: path("M0 4a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v7a1 1 0 0 1-1 1H1a1 1 0 0 1-1-1zM15 4a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v7a1 1 0 0 1-1 1H16a1 1 0 0 1-1-1z");
}
/* A room as a model seen from above: white walls with a thickness, standing on the page. */
.model {
  --thick: 9px;
  position: relative;
  border: var(--thick) solid var(--wall);
  border-radius: 6px;
  background: var(--floor);
  box-shadow:
    0 0 0 0.5px rgb(20 28 40 / 16%),
    0 2px 3px rgb(20 28 40 / 8%),
    14px 30px 60px -24px rgb(20 28 40 / 34%);
}
/* Three windows in the left wall, and the daylight they throw across the floor. */
.windows {
  position: absolute;
  inset: 0 auto 0 calc(-1 * var(--thick));
  width: var(--thick);
  background: linear-gradient(
    transparent 9%, var(--glass) 9% 28%, transparent 28% 41%, var(--glass) 41% 60%,
    transparent 60% 73%, var(--glass) 73% 92%, transparent 92%
  );
}
.daylight {
  position: absolute;
  inset: 0;
  overflow: hidden;
}
.daylight::before {
  content: "";
  position: absolute;
  inset: 0;
  transform: skewY(14deg);
  transform-origin: 0 0;
  background: linear-gradient(
    transparent 9%, var(--sun) 9.8% 27.2%, transparent 28% 41%, var(--sun) 41.8% 59.2%,
    transparent 60% 73%, var(--sun) 73.8% 91.2%, transparent 92%
  );
  /* Light has no sharp edge so far from the window. */
  filter: blur(5px);
  mask-image: linear-gradient(to right, #000 15%, transparent 96%);
}
/* The shadow that the walls throw on the floor. */
.daylight::after {
  content: "";
  position: absolute;
  inset: 0;
  box-shadow:
    inset 0 0 0 0.5px rgb(20 28 40 / 20%),
    inset 3px 7px 10px -3px rgb(20 28 40 / 22%);
}
.press {
  display: inline-grid;
  place-items: center;
  min-height: 52px;
  padding: 12px 26px;
  /* Seen only when the computer uses its own few colours. */
  border: 1px solid transparent;
  border-radius: var(--corner);
  background: var(--ink);
  color: #fff;
  font: inherit;
  font-weight: 600;
  letter-spacing: -0.015em;
  text-decoration: none;
  cursor: pointer;
  user-select: none;
  transition:
    transform 160ms var(--ease-out),
    background-color 160ms ease;
}
.press.small {
  flex: none;
  min-height: 44px;
  padding: 8px 16px;
  border-radius: var(--corner-small);
}
@media (hover: hover) and (pointer: fine) {
  .press:hover {
    background-color: var(--button-over);
  }
}
.press:active {
  transform: scale(0.97);
  background-color: var(--button-down);
}
@media (prefers-reduced-motion: reduce) {
  .press:active {
    transform: none;
  }
}
`;

/**
 * The colours, letters and movements that every page shares. As text, so the student page needs no
 * files. Daylight comes from the left, so every shadow falls to the right and down.
 */
export const look = /* CSS */ `
:root {
  --paper: #f3efe7;
  --floor: #fbf9f4;
  --ink: #1c2529;
  --quiet: #59646a;
  --line: rgb(28 37 41 / 12%);
  --birch: linear-gradient(105deg, #f8ead0, #f0dbb6);
  --petrol: #35606b;
  --red: #c6331e;
  --glass: #c9dfe4;
  --on-floor:
    inset 0 1px 0 rgb(255 255 255 / 75%), 0 0 0 0.5px rgb(96 66 24 / 28%),
    1px 2px 2px rgb(70 48 18 / 12%), 5px 9px 16px -4px rgb(70 48 18 / 24%);
  --ease-out: cubic-bezier(0.23, 1, 0.32, 1);
  --ease-glide: cubic-bezier(0.32, 0.72, 0, 1);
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
  background: var(--paper);
  color: var(--ink);
  font: 1.0625rem/1.5 -apple-system, BlinkMacSystemFont, "Segoe UI Variable Text", "Segoe UI", Roboto,
    sans-serif;
  -webkit-font-smoothing: antialiased;
}
h1 {
  font-weight: 650;
  line-height: 1.04;
  letter-spacing: -0.035em;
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
/* Three windows in the left wall, and the daylight they throw across the floor. */
.windows {
  position: absolute;
  inset: 0 auto 0 -6px;
  width: 6px;
  background: linear-gradient(
    transparent 9%, var(--glass) 9% 28%, transparent 28% 41%, var(--glass) 41% 60%,
    transparent 60% 73%, var(--glass) 73% 92%, transparent 92%
  );
}
.daylight {
  position: absolute;
  inset: 0;
  overflow: hidden;
  background: rgb(120 96 56 / 6%);
}
.daylight::before {
  content: "";
  position: absolute;
  inset: 0;
  transform: skewY(14deg);
  transform-origin: 0 0;
  background: linear-gradient(
    transparent 9%, #fffdf7 9.6% 27.4%, transparent 28% 41%, #fffdf7 41.6% 59.4%,
    transparent 60% 73%, #fffdf7 73.6% 91.4%, transparent 92%
  );
  mask-image: linear-gradient(to right, #000 25%, transparent 92%);
}
.press {
  display: inline-grid;
  place-items: center;
  min-height: 52px;
  padding: 12px 24px;
  border: 0;
  border-radius: 12px;
  background: var(--red);
  box-shadow:
    inset 0 1px 0 rgb(255 255 255 / 22%),
    0 1px 2px rgb(110 24 10 / 30%),
    0 8px 18px -8px rgb(150 34 16 / 55%);
  color: #fff;
  font: inherit;
  font-weight: 650;
  letter-spacing: -0.01em;
  text-decoration: none;
  cursor: pointer;
  user-select: none;
  transition:
    transform 160ms var(--ease-out),
    background-color 160ms ease;
}
.press:active {
  transform: scale(0.97);
  background-color: #a82814;
}
@media (hover: hover) and (pointer: fine) {
  .press:hover {
    background-color: #b52c18;
  }
}
@media (prefers-reduced-motion: reduce) {
  .press:active {
    transform: none;
  }
}
`;

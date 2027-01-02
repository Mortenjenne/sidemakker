import { designTokens } from "./design-tokens";

/** Shared styles are inlined so the student plan needs no extra files. */
export const look = /* CSS */ `
${designTokens}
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
  font: var(--text-body)/1.5 var(--font-ui);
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
  font-size: var(--text-body);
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
  min-height: var(--target-large);
  padding: 12px 26px;
  /* Seen only when the computer uses its own few colours, or is asked for more contrast. */
  border: 1px solid transparent;
  border-radius: var(--corner-button);
  background: var(--ink);
  box-shadow: var(--button-light);
  color: var(--wall);
  font: inherit;
  font-weight: 600;
  letter-spacing: -0.015em;
  text-decoration: none;
  cursor: pointer;
  user-select: none;
  transition:
    transform var(--motion-quick) var(--ease-out),
    background-color var(--motion-quick) ease;
}
.press.small {
  flex: none;
  min-height: var(--target-size);
  padding: var(--space-s) var(--space-m);
}
.press.workspace-action {
  min-height: var(--target-size);
  padding: var(--space-s) var(--space-button);
  font-size: var(--text-note);
  line-height: 1.2;
  white-space: normal;
  /* A long name inside is broken, instead of making the page wider. */
  max-width: 100%;
  overflow-wrap: anywhere;
}
.press.workspace-action.secondary {
  background: var(--button-quiet);
  box-shadow: none;
  color: var(--ink);
}
.press.workspace-action.secondary:active {
  background: var(--button-quiet-down);
}
@media (prefers-contrast: more) {
  .press.workspace-action.secondary {
    border-color: var(--ink);
  }
}
@media (hover: hover) and (pointer: fine) {
  .press:hover {
    background-color: var(--button-over);
  }
  .press.workspace-action.secondary:hover:not(:active) {
    background: var(--button-quiet-over);
  }
}
.press:active {
  transform: scale(0.97);
  background-color: var(--button-down);
  /* Down at once, and a little softer on the way up. */
  transition-duration: var(--motion-press);
}
@media (prefers-reduced-motion: reduce) {
  .press:active {
    transform: none;
  }
}
`;

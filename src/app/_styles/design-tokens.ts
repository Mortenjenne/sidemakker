/** Shared CSS tokens. The public plan inlines these with its stylesheet. */
export const designTokens = /* CSS */ `
:root {
  --brand: #ffd400;
  --ink: #171b20;
  --quiet: #505b65;
  --wrong: #b51c26;
  --wall: #fff;
  --line: #d3dade;
  --line-control: #aab7bf;
  --line-field: #7f848d;
  --page: #f4f5f6;
  --paper: #fcfcfa;
  --sidebar: #f0f3f4;
  --drawing-paper: #edf1f2;
  --drawing-floor: #e0e6e8;
  --drawing-metre: rgb(37 56 71 / 9%);
  --drawing-window: #a8c0ce;
  --floor: #e9ebed;
  --sun: #fbfcfc;
  --glass: #bcd3de;
  --tabletop: linear-gradient(115deg, #fff, #f3f4f5);
  --table-edge: #cfd3d7;
  --button-over: #35414a;
  --button-down: #474a53;
  --button-quiet: #e9edf0;
  --button-quiet-over: #dfe5e9;
  --button-quiet-down: #d3dade;
  /* A fine edge of light from above, and a soft shadow on the page. */
  --button-light: inset 0 1px 0 rgb(255 255 255 / 16%), 0 1px 2px rgb(20 28 40 / 20%);
  --well: #11653a;
  --well-paper: #ecf9f0;
  --well-line: #bfe5cc;
  --wrong-paper: #fff0f0;
  --wrong-line: #f6c9cb;
  --navigation: #274c78;
  --navigation-selected: #dee8f1;
  --surface-hover: #e8edf0;
  /* The dark room around the show. */
  --stage: #0c0e12;

  /* By name, because plain system-ui is so wide on Linux that long names leave their tables. */
  --font-ui: -apple-system, BlinkMacSystemFont, "Segoe UI Variable Text", "Segoe UI",
    Roboto, sans-serif;
  --font-code: ui-monospace, "SF Mono", Consolas, monospace;
  --text-small: 0.8125rem;
  --text-note: 0.9375rem;
  --text-body: 1.0625rem;
  --text-heading-small: 1.125rem;
  --weight-medium: 550;
  --weight-strong: 650;

  --space-xs: 4px;
  --space-s: 8px;
  --space-control: 12px;
  --space-m: 16px;
  --space-button: 18px;
  --space-l: 24px;
  --space-xl: 32px;
  --corner-control: 6px;
  /* Half of the largest button, so the ends are round, also when the text needs two lines. */
  --corner-button: 26px;
  --corner-small: 11px;
  --corner: 14px;
  --corner-large: 20px;
  --target-size: 44px;
  --target-large: 52px;
  --ease-out: cubic-bezier(0.23, 1, 0.32, 1);
  --motion-press: 100ms;
  --motion-quick: 160ms;

  --lifted:
    inset 0 1px 0 var(--wall), 0 2px 0 var(--table-edge),
    1px 4px 4px rgb(20 28 40 / 10%), 6px 13px 22px -6px rgb(20 28 40 / 26%);
  /* A name that is chosen, or on its way to another seat. */
  --chosen-edge: 0 0 0 5px var(--navigation);
  --chosen-edge-outside: 0 0 0 2px var(--navigation);
  --chosen-shadow: 0 8px 18px -2px rgb(20 28 40 / 34%);
  --lifted-name: var(--chosen-edge-outside), 0 14px 28px -4px rgb(20 28 40 / 40%);
  --drawing-shadow: 0 0 0 1px #98a7af, 2px 5px 12px rgb(37 56 71 / 7%);
  color-scheme: light;
}
`;

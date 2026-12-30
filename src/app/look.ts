/** The colours and letters that every page shares. As text, so the student page needs no files. */
export const look = /* CSS */ `
:root {
  --paper: #f3efe6;
  --table: #fffdf8;
  --ink: #1d2a35;
  --faint: #b9b7ab;
  --quiet: #56616a;
  --red: #c8321f;
  color-scheme: light;
}
* {
  box-sizing: border-box;
  margin: 0;
}
body {
  background: var(--paper);
  color: var(--ink);
  font: 1.0625rem/1.5 "Avenir Next", Avenir, "Segoe UI", Roboto, "Helvetica Neue", sans-serif;
}
`;

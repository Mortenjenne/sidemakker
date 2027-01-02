const strokes = {
  expandSidebar: "M3 5h18v14H3z M9 5v14m4-10 3 3-3 3",
  foldSidebar: "M3 5h18v14H3z M9 5v14m7-10-3 3 3 3",
  menu: "M4 6h16M4 12h16M4 18h16",
  close: "m6 6 12 12M18 6 6 18",
  check: "m5 12 4 4L19 6",
  class:
    "M13 8a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0ZM3 20v-1a4 4 0 0 1 4-4h5a4 4 0 0 1 4 4v1m0-15a3.5 3.5 0 0 1 0 7m3 3.3a4 4 0 0 1 2 3.5V20",
  add: "M12 5v14M5 12h14",
  plan: "M3 4h18v16H3z M12 4v7H3m9 0h9m-6 0v9",
  students: "M15.5 8a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0ZM5 20v-1a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v1",
  rules: "M9 12h6M9 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm12 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z",
  rename: "M4 20h4L19 9l-4-4L4 16v4Zm9-13 4 4",
  remove: "M4 7h16M9 7V4h6v3M6.5 7l1 13h9l1-13M10 11v5m4-5v5",
  more: "M4 12a1 1 0 1 0 2 0 1 1 0 1 0-2 0m7 0a1 1 0 1 0 2 0 1 1 0 1 0-2 0m7 0a1 1 0 1 0 2 0 1 1 0 1 0-2 0",
  next: "m9 6 6 6-6 6",
  logout: "M10 4H5v16h5m5-12 4 4-4 4m-6-4h10",
  undo: "M4 9h10a5.5 5.5 0 0 1 0 11H8M4 9l4.5-4.5M4 9l4.5 4.5",
  tables: "M3 5h8v5H3z M13 5h8v5h-8z M3 14h8v5H3z M13 14h8v5h-8z",
  table: "M4 6h16v8H4z M7 17h3m4 0h3",
  left: "M19 12H5m6-6-6 6 6 6",
  right: "M5 12h14m-6-6 6 6-6 6",
  up: "M12 19V5m-6 6 6-6 6 6",
  down: "M12 5v14m-6-6 6 6 6-6",
  turn: "M20 4v5h-5M19.4 9A8 8 0 1 0 20 13",
  lock: "M6 11h12v9H6z M8.5 11V8a3.5 3.5 0 0 1 7 0v3",
  unlock: "M6 11h12v9H6z M8.5 11V8a3.5 3.5 0 0 1 6.8-1.2",
  shows: "M3 5h18v11H3z M8 20h8m-4-4v4M10.5 8.2v4.6l3.8-2.3z",
  shuffle: "M4 7h3l10 10h3m-4-4 4 4-4 4M4 17h3l3-3m4-4 3-3h3m-4-4 4 4-4 4",
};

export function DeskIcon({ name }: { name: keyof typeof strokes }) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={strokes[name]} />
    </svg>
  );
}

const strokes = {
  sidebar: "M3 5h18v14H3z M9 5v14",
  menu: "M4 6h16M4 12h16M4 18h16",
  close: "m6 6 12 12M18 6 6 18",
  class: "M3 8a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z",
  plan: "M3 4h18v16H3z M12 4v7H3m9 0h9m-6 0v9",
  students: "M15.5 8a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0ZM5 20v-1a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v1",
  logout: "M10 4H5v16h5m5-12 4 4-4 4m-6-4h10",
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

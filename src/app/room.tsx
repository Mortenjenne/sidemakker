import type { ReactNode } from "react";
import { texts } from "../texts";

/** The page as an architect's drawing: walls, a door, and a row of tables along the far wall. */
export function Room({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="room">
      <p className="name">{texts.name}</p>
      <div className="middle">
        <h1>{title}</h1>
        {children}
      </div>
      <div className="other-tables" aria-hidden="true" />
      <svg className="door" viewBox="0 0 90 90" aria-hidden="true">
        <path className="opening" d="M4 88H86" />
        <path className="swing" d="M4 6A82 82 0 0 1 86 88" />
        <path className="leaf" d="M4 88V6" />
      </svg>
    </main>
  );
}

import type { ReactNode } from "react";
import { texts } from "../../texts";

/** A page as a classroom seen from above, with daylight from the windows and the rest of the class. */
export function Room({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="page">
      <main className="room model">
        <div className="daylight" aria-hidden="true" />
        <div className="windows" aria-hidden="true" />
        <p className="brand">{texts.name}</p>
        <div className="middle">
          <h1>{title}</h1>
          {children}
        </div>
        <div className="class-mates" aria-hidden="true">
          {Array.from({ length: 9 }, (_, i) => (
            <i key={i} />
          ))}
        </div>
        <svg className="door" viewBox="0 0 90 90" aria-hidden="true">
          <path className="opening" d="M6 85.2H86" />
          <path className="swing" d="M4 6A82 82 0 0 1 86 88" />
          <path className="leaf" d="M4 88V6" />
        </svg>
      </main>
    </div>
  );
}

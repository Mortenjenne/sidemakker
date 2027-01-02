import type { CSSProperties } from "react";
import { showTexts } from "../../../../../../texts/show";
import styles from "./preparing.module.css";

/**
 * What the button shows while the film gets ready. Everything moves by CSS alone, because the page is
 * too busy to move anything itself.
 */
export function Preparing() {
  const { preparing, gettingReady } = showTexts;
  return (
    <span className={styles.preparing}>
      <span className={styles.heard}>{preparing}</span>
      <svg className={styles.parachute} viewBox="0 0 24 24" aria-hidden>
        <path
          className={styles.canopy}
          d="M2.5 10.5a9.5 8.5 0 0 1 19 0q-2.4-1.9-4.75 0-2.4-1.9-4.75 0-2.4-1.9-4.75 0-2.35-1.9-4.75 0z"
        />
        <path className={styles.lines} d="M2.5 10.5 12 19l9.5-8.5M7.25 10.5 12 19l4.75-8.5" />
        <circle cx="12" cy="19.6" r="1.9" />
      </svg>
      <span className={styles.words} aria-hidden>
        {gettingReady.map((words, i) => (
          <span key={words} style={{ "--turn": i } as CSSProperties}>
            {words}
          </span>
        ))}
      </span>
    </span>
  );
}

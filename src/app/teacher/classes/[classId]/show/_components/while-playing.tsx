import { useEffect, useState } from "react";
import type { Words } from "../../../../../../shows/parachute/words";
import { showTexts, texts } from "../../../../../../texts/show";
import styles from "./while-playing.module.css";

/** How long the button stays after a tap, in milliseconds. */
const PATIENCE = 4000;

/** What is written on the film, and the way out of it: a tap anywhere, because a smartboard has no Esc. */
export function WhilePlaying({ words, onSkip }: { words: Words; onSkip: () => void }) {
  const [taps, setTaps] = useState(0);
  const [isAwake, setAwake] = useState(false);
  useEffect(() => {
    if (taps === 0) return;
    setAwake(true);
    const timer = setTimeout(() => setAwake(false), PATIENCE);
    return () => clearTimeout(timer);
  }, [taps]);

  return (
    <div
      className={styles.film}
      data-awake={isAwake || undefined}
      onPointerDown={() => setTaps(taps + 1)}
    >
      <button className={`press ${styles.skip}`} onClick={onSkip}>
        {showTexts.skip}
      </button>
      {words.inAir > 0 && <p className={styles.inAir}>{showTexts.inAir(words.inAir)}</p>}
      <Landed words={words} />
    </div>
  );
}

/** Those who have just landed. They stay while they fade out. */
function Landed({ words }: { words: Words }) {
  const [last, setLast] = useState(words);
  if (words.table !== null && words !== last) setLast(words);
  return (
    <div className={styles.landed} data-on={words.table !== null || undefined} aria-live="polite">
      <p className={styles.names}>
        {last.landed.map((name, i) => (
          <span key={name}>
            {i > 0 && <i>{showTexts.and}</i>}
            {name}
          </span>
        ))}
      </p>
      {last.table !== null && <p className={styles.table}>{texts.plan.table(last.table)}</p>}
    </div>
  );
}

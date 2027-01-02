import type { CSSProperties } from "react";
import { texts } from "../../../../../texts";
import type { Room } from "../../../../../room/room";
import { metresAlong } from "../_lib/metres-along";
import styles from "./metres.module.css";

/**
 * How long the walls are, in metres from the corner by the board and the windows. Each number stands at
 * its line on the floor. A screen reader gets the size of the room from the line under the heading.
 */
export function Metres({ room }: { room: Room }) {
  return (
    <div aria-hidden>
      <Wall length={room.width} className={styles.across} />
      <Wall length={room.depth} className={styles.down} />
    </div>
  );
}

function Wall({ length, className }: { length: number; className: string | undefined }) {
  return (
    <div className={`${styles.wall} ${className}`}>
      {metresAlong(length).map(({ metres, share, isLast }) => (
        <span key={metres} style={{ "--at": `${share * 100}%` } as CSSProperties}>
          {metres.toLocaleString(texts.language)}
          {isLast && " m"}
        </span>
      ))}
    </div>
  );
}

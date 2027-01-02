import { useState } from "react";
import type { Student } from "../../../../../server/planner";
import { teacherTexts } from "../../../../../texts/teacher";
import { mark } from "../_lib/mark";
import type { Arranging } from "../_lib/use-arranging";
import styles from "./waiting-list.module.css";

type Props = { students: readonly Student[]; arranging: Arranging };

/** Those who have no seat yet, as name tags that can be given one. */
export function WaitingList({ students, arranging }: Props) {
  const { chosen, lifted, pressWaiting } = arranging;
  const [visited, setVisited] = useState<string | null>(null);
  const stop = students.find(({ id }) => id === visited) ?? students[0];
  return (
    <section className={styles.list}>
      <h2 id="waiting">{teacherTexts.moving.waiting}</h2>
      <ul className={styles.waiting} aria-labelledby="waiting">
        {students.map(({ id, name }) => (
          <li key={id}>
            <button
              type="button"
              data-student={id}
              data-steer
              data-chosen={mark(id === chosen)}
              data-lifted={mark(id === lifted?.student)}
              aria-pressed={id === chosen}
              tabIndex={id === stop?.id ? 0 : -1}
              onFocus={() => setVisited(id)}
              onClick={() => pressWaiting(id)}
            >
              {/* `glide` finds the names by this, so they can move from here to their seats. */}
              <span data-glides>{name}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

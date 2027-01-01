import type { Student } from "../../../../../server/planner";
import styles from "./waiting-list.module.css";

/** Those who have no seat yet, as name tags. */
export function WaitingList({ students }: { students: readonly Student[] }) {
  return (
    <ul className={styles.waiting}>
      {students.map(({ id, name }) => (
        // `glide` finds the names by this, so they can move from here to their seats.
        <li key={id} data-glides>
          {name}
        </li>
      ))}
    </ul>
  );
}

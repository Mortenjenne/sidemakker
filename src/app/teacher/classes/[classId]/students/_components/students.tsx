import type { Student } from "../../../../../../server/planner";
import { teacherTexts } from "../../../../../../texts/teacher";
import styles from "../../../../_components/class-desk.module.css";

export function Students({ students }: { students: Student[] }) {
  return (
    <main>
      <div className={styles.rosterTitle}>
        <h2>{teacherTexts.studentsTab}</h2>
        <span>{students.length}</span>
      </div>
      {students.length === 0 ? (
        <p>{teacherTexts.noStudents}</p>
      ) : (
        <ul role="list" className={styles.students}>
          {students.map(({ id, name }) => (
            <li key={id}>{name}</li>
          ))}
        </ul>
      )}
    </main>
  );
}

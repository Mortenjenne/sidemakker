import { teacherTexts } from "../../texts/teacher";
import styles from "./no-classes.module.css";

/** What a new teacher sees in the dashboard before they have a class. */
export function NoClasses() {
  return (
    <main className={styles.empty}>
      <h1>{teacherTexts.noClasses.title}</h1>
      <p>{teacherTexts.noClasses.text}</p>
    </main>
  );
}

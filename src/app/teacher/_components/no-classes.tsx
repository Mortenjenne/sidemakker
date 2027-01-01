import { teacherTexts } from "../../../texts/teacher";
import { NEW_CLASS } from "../_lib/addresses";
import { Notifications } from "./notifications";
import styles from "./no-classes.module.css";

/** What a new teacher sees in the dashboard before they have a class. */
export function NoClasses() {
  return (
    <main className={styles.empty}>
      <h1>{teacherTexts.noClasses.title}</h1>
      <p>{teacherTexts.noClasses.text}</p>
      <a className="press workspace-action" href={NEW_CLASS}>
        {teacherTexts.newClass.title}
      </a>
      <Notifications />
    </main>
  );
}

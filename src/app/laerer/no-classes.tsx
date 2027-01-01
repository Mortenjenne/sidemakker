import { teacherTexts } from "../../texts/teacher";
import { Room } from "../room";
import styles from "./no-classes.module.css";

/** What a new teacher sees. An empty room, and the way out. */
export function NoClasses() {
  return (
    <Room title={teacherTexts.noClasses.title}>
      <p>{teacherTexts.noClasses.text}</p>
      <form className={styles.out} method="post" action="/laerer/logout">
        <button className="press">{teacherTexts.logOut}</button>
      </form>
    </Room>
  );
}

import type { ReactNode } from "react";
import { teacherTexts, texts } from "../../texts/teacher";
import styles from "./top-bar.module.css";

/**
 * The name, and the way out. Logging out is an ordinary form, so the browser asks first if a plan
 * isn't saved, just as when the page is closed.
 */
export function TopBar({ controls }: { controls?: ReactNode }) {
  return (
    <div className={styles.bar}>
      <div className={styles.leading}>
        <p className="brand">{texts.name}</p>
        {controls}
      </div>
      <form method="post" action="/laerer/logout">
        <button className={styles.quiet}>{teacherTexts.logOut}</button>
      </form>
    </div>
  );
}

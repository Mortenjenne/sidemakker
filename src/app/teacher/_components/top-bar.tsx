import type { ReactNode } from "react";
import { teacherTexts, texts } from "../../../texts/teacher";
import { DeskIcon } from "./desk-icon";
import { LOGOUT } from "../_lib/addresses";
import styles from "./top-bar.module.css";

/**
 * The name, and the way out. Logging out is an ordinary form, so the browser asks first if a plan
 * isn't saved, just as when the page is closed.
 */
export function TopBar({ controls }: { controls?: ReactNode }) {
  return (
    <header className={styles.bar} data-classes={Boolean(controls)}>
      <div className={styles.leading}>
        <p className="brand">{texts.name}</p>
        {controls}
      </div>
      <form method="post" action={LOGOUT}>
        <button className={styles.quiet}>
          <DeskIcon name="logout" />
          {teacherTexts.logOut}
        </button>
      </form>
    </header>
  );
}

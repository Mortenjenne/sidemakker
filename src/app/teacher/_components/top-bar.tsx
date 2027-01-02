import type { ReactNode } from "react";
import type { ClassSummary } from "../../../server/classes";
import { teacherTexts, texts } from "../../../texts/teacher";
import { LOGOUT } from "../_lib/addresses";
import { ClassMenu } from "./class-menu";
import { DeskIcon } from "./desk-icon";
import styles from "./top-bar.module.css";

type Props = {
  who: string;
  /** What opens and folds the classes. */
  controls?: ReactNode;
  /** The class that is open. */
  active?: ClassSummary;
};

/**
 * Whose page it is, where in it, and the way out. What belongs to the class is below, by the work.
 * Logging out is an ordinary form, so the browser asks first if a plan isn't saved, just as when the
 * page is closed.
 */
export function TopBar({ who, controls, active }: Props) {
  return (
    <header className={styles.bar} data-classes={Boolean(controls)} data-open={Boolean(active)}>
      <div className={styles.leading}>
        <p className="brand">{texts.name}</p>
        {controls}
      </div>
      <div className={styles.place}>
        <div className={styles.trail}>
          <Who who={who} />
          <DeskIcon name="next" />
          <p className={active ? undefined : styles.here}>{teacherTexts.classes}</p>
          {active && <DeskIcon name="next" />}
        </div>
        {active && (
          <>
            <h1 className={styles.className} title={active.name}>
              {active.name}
            </h1>
            <ClassMenu key={active.id} active={active} />
          </>
        )}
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

/** Who is logged in. On a phone it is below the classes, because the bar has no space for it. */
export function Who({ who }: { who: string }) {
  return (
    <p className={styles.who}>
      <DeskIcon name="students" />
      <span className={styles.hidden}>{teacherTexts.loggedInAs} </span>
      <span>{who}</span>
    </p>
  );
}

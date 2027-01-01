import type { Ref } from "react";
import type { ClassSummary } from "../../server/classes";
import { teacherTexts } from "../../texts/teacher";
import styles from "./class-desk.module.css";
import { DeskIcon } from "./desk-icon";
import { classAddress } from "./teacher-page";

export function ClassSidebar({
  classes,
  activeId,
  folded,
}: {
  classes: ClassSummary[];
  activeId: number;
  folded: boolean;
}) {
  return (
    <aside id="classes" className={styles.sidebar} data-folded={folded}>
      <div className={styles.sidebarInner}>
        <p className={styles.sidebarLabel}>{teacherTexts.classes}</p>
        <ClassLinks classes={classes} activeId={activeId} />
      </div>
    </aside>
  );
}

export function ClassDrawer({
  drawer,
  classes,
  activeId,
}: {
  drawer: Ref<HTMLDialogElement>;
  classes: ClassSummary[];
  activeId: number;
}) {
  return (
    <dialog
      ref={drawer}
      id="class-drawer"
      className={styles.drawer}
      aria-label={teacherTexts.classes}
    >
      <div className={styles.drawerHeader}>
        <strong>{teacherTexts.classes}</strong>
        <form method="dialog">
          <button className={styles.control} aria-label={teacherTexts.closeClasses}>
            <DeskIcon name="close" />
          </button>
        </form>
      </div>
      <ClassLinks classes={classes} activeId={activeId} />
    </dialog>
  );
}

function ClassLinks({ classes, activeId }: { classes: ClassSummary[]; activeId: number }) {
  return (
    <nav className={styles.classes} aria-label={teacherTexts.classes}>
      {classes.map(({ id, name }) => (
        <a
          key={id}
          data-class-navigation
          href={classAddress(id)}
          aria-current={id === activeId ? "true" : undefined}
        >
          <DeskIcon name="class" />
          <span>{name}</span>
        </a>
      ))}
    </nav>
  );
}

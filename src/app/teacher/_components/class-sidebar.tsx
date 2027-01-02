import type { Ref } from "react";
import type { ClassSummary } from "../../../server/classes";
import { teacherTexts } from "../../../texts/teacher";
import styles from "./class-desk.module.css";
import { DeskIcon } from "./desk-icon";
import { Who } from "./top-bar";
import { classAddress, NEW_CLASS } from "../_lib/addresses";

type ListProps = {
  classes: ClassSummary[];
  activeId: number | undefined;
  /** True on the page where a class is made. */
  isNew: boolean;
};

export function ClassSidebar({ folded, ...list }: ListProps & { folded: boolean }) {
  return (
    <aside id="classes" className={styles.sidebar} data-folded={folded}>
      <div className={styles.sidebarInner}>
        <p className={styles.sidebarLabel}>{teacherTexts.classes}</p>
        <ClassLinks {...list} />
      </div>
    </aside>
  );
}

type DrawerProps = ListProps & { who: string; drawer: Ref<HTMLDialogElement> };

export function ClassDrawer({ who, drawer, ...list }: DrawerProps) {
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
      <ClassLinks {...list} />
      <div className={styles.drawerFooter}>
        <Who who={who} />
      </div>
    </dialog>
  );
}

function ClassLinks({ classes, activeId, isNew }: ListProps) {
  return (
    <>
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
      <div className={styles.classes}>
        <a data-class-navigation href={NEW_CLASS} aria-current={isNew ? "page" : undefined}>
          <DeskIcon name="add" />
          <span>{teacherTexts.newClass.title}</span>
        </a>
      </div>
    </>
  );
}

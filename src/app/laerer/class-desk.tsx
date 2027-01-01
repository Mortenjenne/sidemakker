"use client";

import { useEffect, useRef, useState, type ReactNode, type Ref } from "react";
import type { ClassSummary } from "../../server/classes";
import { teacherTexts } from "../../texts/teacher";
import styles from "./class-desk.module.css";
import { classAddress, LAST_CLASS, SIDEBAR, STUDENTS_TAB } from "./teacher-page";
import { TopBar } from "./top-bar";

type Props = {
  classes: ClassSummary[];
  active?: ClassSummary;
  tab?: typeof STUDENTS_TAB;
  folded: boolean;
  children: ReactNode;
};

export function ClassDesk({ classes, active, tab, folded, children }: Props) {
  const [closed, setClosed] = useState(folded);
  const drawer = useRef<HTMLDialogElement>(null);
  const activeId = active?.id;

  useEffect(() => {
    const remember = () => {
      drawer.current?.close();
      if (activeId !== undefined) savePreference(LAST_CLASS, String(activeId));
    };
    remember();
    window.addEventListener("pageshow", remember);
    return () => window.removeEventListener("pageshow", remember);
  }, [activeId]);

  function fold() {
    setClosed(!closed);
    savePreference(SIDEBAR, closed ? "open" : "folded");
  }

  return (
    <div className={`page ${styles.desk}`}>
      <TopBar
        controls={
          active && (
            <ClassControls folded={closed} fold={fold} open={() => drawer.current?.showModal()} />
          )
        }
      />
      <div className={styles.workspace}>
        {active && (
          <aside id="classes" className={styles.sidebar} hidden={closed}>
            <ClassLinks classes={classes} activeId={active.id} />
          </aside>
        )}
        <div className={styles.content}>
          {active && <ClassTabs active={active} tab={tab} />}
          {children}
        </div>
      </div>
      {active && <ClassDrawer drawer={drawer} classes={classes} activeId={active.id} />}
    </div>
  );
}

function ClassControls({
  folded,
  fold,
  open,
}: {
  folded: boolean;
  fold: () => void;
  open: () => void;
}) {
  return (
    <>
      <button
        type="button"
        className={`${styles.control} ${styles.desktopControl}`}
        aria-controls="classes"
        aria-expanded={!folded}
        onClick={fold}
      >
        {teacherTexts.classes}
      </button>
      <button
        type="button"
        className={`${styles.control} ${styles.mobileControl}`}
        aria-haspopup="dialog"
        aria-controls="class-drawer"
        onClick={open}
      >
        {teacherTexts.classes}
      </button>
    </>
  );
}

function ClassDrawer({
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
          <button className={styles.control}>{teacherTexts.closeClasses}</button>
        </form>
      </div>
      <ClassLinks classes={classes} activeId={activeId} />
    </dialog>
  );
}

function ClassLinks({ classes, activeId }: { classes: ClassSummary[]; activeId: number }) {
  // A full navigation lets the browser warn if the planner is still saving.
  return (
    <nav className={styles.classes} aria-label={teacherTexts.classes}>
      {classes.map(({ id, name }) => (
        <a key={id} href={classAddress(id)} aria-current={id === activeId ? "true" : undefined}>
          {name}
        </a>
      ))}
    </nav>
  );
}

function ClassTabs({ active, tab }: Pick<Props, "tab"> & { active: ClassSummary }) {
  return (
    <div className={styles.classBar}>
      <p className={styles.className}>{active.name}</p>
      <nav className={styles.tabs} aria-label={teacherTexts.classTabs}>
        <a href={classAddress(active.id)} aria-current={!tab ? "page" : undefined}>
          {teacherTexts.planTab}
        </a>
        <a href={classAddress(active.id, STUDENTS_TAB)} aria-current={tab ? "page" : undefined}>
          {teacherTexts.studentsTab}
        </a>
      </nav>
    </div>
  );
}

function savePreference(name: string, value: string) {
  const secure = location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${name}=${value}; Path=/laerer; Max-Age=31536000; SameSite=Lax${secure}`;
}

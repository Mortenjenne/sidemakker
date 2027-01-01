"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type MouseEvent,
  type ReactNode,
  type Ref,
  type RefObject,
} from "react";
import type { ClassSummary } from "../../server/classes";
import { teacherTexts } from "../../texts/teacher";
import styles from "./class-desk.module.css";
import { BlockClassNavigation } from "./class-navigation";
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
  const [blocked, setBlocked] = useState(false);
  const [tried, setTried] = useState(false);
  const drawer = useRef<HTMLDialogElement>(null);
  const { closed, fold } = useClassPreferences(folded, active?.id, drawer);

  const reportBlocked = useCallback((value: boolean) => {
    setBlocked(value);
    if (!value) setTried(false);
  }, []);

  function keepUnsavedPlan(event: MouseEvent) {
    if (!blocked || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (!(event.target instanceof Element && event.target.closest("a[data-class-navigation]")))
      return;
    event.preventDefault();
    drawer.current?.close();
    setTried(true);
  }

  return (
    <div className={`page ${styles.desk}`} onClick={keepUnsavedPlan}>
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
          {blocked && tried && (
            <p className={styles.saveNotice} role="alert">
              {teacherTexts.saveBeforeLeaving}
            </p>
          )}
          <BlockClassNavigation.Provider value={reportBlocked}>
            {children}
          </BlockClassNavigation.Provider>
        </div>
      </div>
      {active && <ClassDrawer drawer={drawer} classes={classes} activeId={active.id} />}
    </div>
  );
}

function useClassPreferences(
  folded: boolean,
  activeId: number | undefined,
  drawer: RefObject<HTMLDialogElement | null>,
) {
  const [closed, setClosed] = useState(folded);

  useEffect(() => {
    const remember = (event?: PageTransitionEvent) => {
      drawer.current?.close();
      if (event?.persisted) setClosed(document.cookie.split("; ").includes(`${SIDEBAR}=folded`));
      if (activeId !== undefined) savePreference(LAST_CLASS, String(activeId));
    };
    remember();
    window.addEventListener("pageshow", remember);
    return () => window.removeEventListener("pageshow", remember);
  }, [activeId, drawer]);

  function fold() {
    setClosed(!closed);
    savePreference(SIDEBAR, closed ? "open" : "folded");
  }

  return { closed, fold };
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
  return (
    <nav className={styles.classes} aria-label={teacherTexts.classes}>
      {classes.map(({ id, name }) => (
        <a
          key={id}
          data-class-navigation
          href={classAddress(id)}
          aria-current={id === activeId ? "true" : undefined}
        >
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
        <a
          data-class-navigation
          href={classAddress(active.id)}
          aria-current={!tab ? "page" : undefined}
        >
          {teacherTexts.planTab}
        </a>
        <a
          data-class-navigation
          href={classAddress(active.id, STUDENTS_TAB)}
          aria-current={tab ? "page" : undefined}
        >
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

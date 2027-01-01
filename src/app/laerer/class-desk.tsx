"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type MouseEvent,
  type ReactNode,
  type RefObject,
} from "react";
import type { ClassSummary } from "../../server/classes";
import { teacherTexts } from "../../texts/teacher";
import styles from "./class-desk.module.css";
import { ClassDrawer, ClassSidebar } from "./class-sidebar";
import { DeskIcon } from "./desk-icon";
import { BlockClassNavigation } from "./class-navigation";
import { classAddress, LAST_CLASS, SIDEBAR, STUDENTS_TAB } from "./teacher-page";
import { TopBar } from "./top-bar";

type Props = {
  classes: ClassSummary[];
  active?: ClassSummary;
  tab?: typeof STUDENTS_TAB;
  folded: boolean;
  /** True on the page where a class is made. */
  isNew?: boolean;
  children: ReactNode;
};

export function ClassDesk({ classes, active, tab, folded, isNew = false, children }: Props) {
  const list = { classes, activeId: active?.id, isNew };
  const hasClasses = classes.length > 0;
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
    <div className={styles.desk} onClick={keepUnsavedPlan}>
      <TopBar
        controls={
          hasClasses && (
            <ClassControls folded={closed} fold={fold} open={() => drawer.current?.showModal()} />
          )
        }
      />
      <div className={styles.workspace}>
        {hasClasses && <ClassSidebar {...list} folded={closed} />}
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
      {hasClasses && <ClassDrawer {...list} drawer={drawer} />}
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
        aria-label={teacherTexts.classes}
        aria-controls="classes"
        aria-expanded={!folded}
        title={folded ? teacherTexts.expandClasses : teacherTexts.foldClasses}
        onClick={fold}
      >
        <DeskIcon name={folded ? "expandSidebar" : "foldSidebar"} />
      </button>
      <button
        type="button"
        className={`${styles.control} ${styles.mobileControl}`}
        aria-label={teacherTexts.classes}
        aria-haspopup="dialog"
        aria-controls="class-drawer"
        onClick={open}
      >
        <DeskIcon name="menu" />
      </button>
    </>
  );
}

function ClassTabs({ active, tab }: Pick<Props, "tab"> & { active: ClassSummary }) {
  return (
    <div className={styles.classBar}>
      <h1 className={styles.className}>{active.name}</h1>
      <nav className={styles.tabs} aria-label={teacherTexts.classTabs}>
        <a
          data-class-navigation
          href={classAddress(active.id)}
          aria-current={!tab ? "page" : undefined}
        >
          <DeskIcon name="plan" />
          {teacherTexts.planTab}
        </a>
        <a
          data-class-navigation
          href={classAddress(active.id, STUDENTS_TAB)}
          aria-current={tab ? "page" : undefined}
        >
          <DeskIcon name="students" />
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

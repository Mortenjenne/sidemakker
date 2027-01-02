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
import { toast } from "sonner";
import type { ClassSummary } from "../../../server/classes";
import { teacherTexts } from "../../../texts/teacher";
import styles from "./class-desk.module.css";
import { ClassMenu } from "./class-menu";
import { ClassDrawer, ClassSidebar } from "./class-sidebar";
import { DeskIcon } from "./desk-icon";
import { BlockClassNavigation } from "../_lib/class-navigation";
import { classAddress, LAST_CLASS, SIDEBAR, type Tab, TEACHER } from "../_lib/addresses";
import { takeDeleted } from "../_lib/leaving";
import { TopBar } from "./top-bar";

type Props = {
  classes: ClassSummary[];
  active?: ClassSummary;
  tab?: Tab;
  folded: boolean;
  /** True on the page where a class is made. */
  isNew?: boolean;
  children: ReactNode;
};

export function ClassDesk({
  classes,
  active,
  tab = "plan",
  folded,
  isNew = false,
  children,
}: Props) {
  useEffect(() => {
    const name = takeDeleted();
    if (name !== null) toast.success(teacherTexts.deletion.done(name));
  }, []);
  const list = { classes, activeId: active?.id, isNew };
  const hasClasses = classes.length > 0;
  const drawer = useRef<HTMLDialogElement>(null);
  const { closed, fold } = useClassPreferences(folded, active?.id, drawer);
  const { isStopped, reportBlocked, keepUnsavedPlan } = useUnsavedPlan(drawer);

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
          {isStopped && (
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

/** Keeps the teacher on the page while a plan isn't saved, and remembers that they tried to leave. */
function useUnsavedPlan(drawer: RefObject<HTMLDialogElement | null>) {
  const [blocked, setBlocked] = useState(false);
  const [tried, setTried] = useState(false);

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

  return { isStopped: blocked && tried, reportBlocked, keepUnsavedPlan };
}

function useClassPreferences(
  folded: boolean,
  activeId: number | undefined,
  drawer: RefObject<HTMLDialogElement | null>,
) {
  const [closed, setClosed] = useState(folded);

  useEffect(() => {
    const remember = (event?: PageTransitionEvent) => {
      // The browser kept the page as it was, but the class can have been changed or deleted since.
      if (event?.persisted && activeId !== undefined) return location.reload();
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

const TABS: { tab: Tab; name: string }[] = [
  { tab: "plan", name: teacherTexts.planTab },
  { tab: "students", name: teacherTexts.studentsTab },
  { tab: "rules", name: teacherTexts.rulesTab },
];

function ClassTabs({ active, tab }: Pick<Props, "tab"> & { active: ClassSummary }) {
  return (
    <div className={styles.classBar}>
      <div className={styles.classTitle}>
        <h1 className={styles.className}>{active.name}</h1>
        <ClassMenu key={active.id} active={active} />
      </div>
      <nav className={styles.tabs} aria-label={teacherTexts.classTabs}>
        {TABS.map((each) => (
          <a
            key={each.tab}
            data-class-navigation
            href={classAddress(active.id, each.tab)}
            aria-current={tab === each.tab ? "page" : undefined}
          >
            <DeskIcon name={each.tab} />
            {each.name}
          </a>
        ))}
      </nav>
    </div>
  );
}

function savePreference(name: string, value: string) {
  const secure = location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${name}=${value}; Path=${TEACHER}; Max-Age=31536000; SameSite=Lax${secure}`;
}

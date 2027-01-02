import type { ClassSummary } from "../../../server/classes";
import { teacherTexts } from "../../../texts/teacher";
import { classAddress, type Tab } from "../_lib/addresses";
import styles from "./class-tabs.module.css";
import { DeskIcon } from "./desk-icon";

const TABS: { tab: Tab; name: string }[] = [
  { tab: "plan", name: teacherTexts.planTab },
  { tab: "students", name: teacherTexts.studentsTab },
  { tab: "rules", name: teacherTexts.rulesTab },
  { tab: "shows", name: teacherTexts.showsTab },
];

/** What there is about the class. Right above the work, because it says what that is. */
export function ClassTabs({ active, tab }: { active: ClassSummary; tab: Tab }) {
  return (
    <nav className={styles.tabs} data-tab={tab} aria-label={teacherTexts.classTabs}>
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
  );
}

import { notFound } from "next/navigation";
import { database, inTime } from "../../../../../server/database";
import { loadPeople } from "../../../../../server/planner";
import { ClassDesk } from "../../../_components/class-desk";
import { openingFailed } from "../../../_lib/opening-failed";
import { activeClass, classIdIn, visit } from "../../../_lib/visit";
import { Rules } from "./_components/rules";

/** Who must sit apart and who together, in one class. */
export default async function RulesPage({ params }: PageProps<"/teacher/classes/[classId]/rules">) {
  const { teacherId, who, folded } = await visit();
  const classId = await classIdIn(params);
  const people = await inTime(loadPeople(database(), teacherId, classId)).catch(openingFailed);
  if (!people) notFound();
  const { classes, students, rules } = people;
  return (
    <ClassDesk
      classes={classes}
      active={activeClass(classes, classId)}
      tab="rules"
      who={who}
      folded={folded}
    >
      <Rules key={classId} classId={classId} students={students} rules={rules} />
    </ClassDesk>
  );
}

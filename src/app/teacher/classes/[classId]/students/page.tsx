import { notFound } from "next/navigation";
import { loadRoster } from "../../../../../server/classes";
import { database, inTime } from "../../../../../server/database";
import { ClassDesk } from "../../../_components/class-desk";
import { openingFailed } from "../../../_lib/opening-failed";
import { activeClass, classIdIn, visit } from "../../../_lib/visit";
import { Students } from "./_components/students";

/** Everyone in one class. */
export default async function StudentsPage({
  params,
}: PageProps<"/teacher/classes/[classId]/students">) {
  const { teacherId, folded } = await visit();
  const classId = await classIdIn(params);
  const roster = await inTime(loadRoster(database(), teacherId, classId)).catch(openingFailed);
  if (!roster) notFound();
  const { classes, students } = roster;
  return (
    <ClassDesk
      classes={classes}
      active={activeClass(classes, classId)}
      tab="students"
      folded={folded}
    >
      <Students students={students} />
    </ClassDesk>
  );
}

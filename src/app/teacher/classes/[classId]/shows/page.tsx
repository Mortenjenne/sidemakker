import { notFound } from "next/navigation";
import { database, inTime } from "../../../../../server/database";
import { loadShowTab } from "../../../../../server/show";
import { ClassDesk } from "../../../_components/class-desk";
import { openingFailed } from "../../../_lib/opening-failed";
import { activeClass, classIdIn, visit } from "../../../_lib/visit";
import { Shows } from "./_components/shows";

/** Where the teacher finds what the class can watch. */
export default async function ShowsPage({ params }: PageProps<"/teacher/classes/[classId]/shows">) {
  const { teacherId, who, folded } = await visit();
  const classId = await classIdIn(params);
  const tab = await inTime(loadShowTab(database(), teacherId, classId)).catch(openingFailed);
  if (!tab) notFound();
  const { classes, isReady } = tab;
  return (
    <ClassDesk
      classes={classes}
      active={activeClass(classes, classId)}
      tab="shows"
      who={who}
      folded={folded}
    >
      <Shows classId={classId} isReady={isReady} />
    </ClassDesk>
  );
}

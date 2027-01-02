import { randomUUID } from "node:crypto";
import { notFound } from "next/navigation";
import { appAddress } from "../../../../server/app-address";
import { database, inTime } from "../../../../server/database";
import { loadPlanner } from "../../../../server/planner";
import { seatDrawingStyles } from "../../../_styles/seat-drawing-styles";
import { ClassDesk } from "../../_components/class-desk";
import { openingFailed } from "../../_lib/opening-failed";
import { activeClass, classIdIn, visit } from "../../_lib/visit";
import { Planner } from "./_components/planner";

/** The seating plan of one class. */
export default async function PlanPage({ params }: PageProps<"/teacher/classes/[classId]">) {
  const { teacherId, who, folded } = await visit();
  const classId = await classIdIn(params);
  const loaded = await inTime(loadPlanner(database(), teacherId, classId)).catch(openingFailed);
  if (!loaded) notFound();
  const { classes, ...planner } = loaded;
  return (
    <ClassDesk classes={classes} active={activeClass(classes, classId)} who={who} folded={folded}>
      <style>{seatDrawingStyles}</style>
      <Planner key={planner.classId} page={randomUUID()} address={appAddress()} {...planner} />
    </ClassDesk>
  );
}

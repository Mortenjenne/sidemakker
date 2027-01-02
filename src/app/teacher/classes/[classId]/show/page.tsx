import { notFound } from "next/navigation";
import { database, inTime } from "../../../../../server/database";
import { loadShow } from "../../../../../server/show";
import { seatDrawingStyles } from "../../../../_styles/seat-drawing-styles";
import { classAddress, LOAD_SHOW } from "../../../_lib/addresses";
import { openingFailed } from "../../../_lib/opening-failed";
import { classIdIn, visit } from "../../../_lib/visit";
import { Show } from "./_components/show";

/**
 * What the class watches on the big screen. Only the name of the class is sent along. The plan is asked
 * for when the show starts.
 */
export default async function ShowPage({ params }: PageProps<"/teacher/classes/[classId]/show">) {
  const { teacherId } = await visit();
  const classId = await classIdIn(params);
  const show = await inTime(loadShow(database(), teacherId, classId)).catch(openingFailed);
  if (!show) notFound();
  return (
    <>
      <style>{seatDrawingStyles}</style>
      <Show
        classId={classId}
        name={show.name}
        isReady={show.plan !== null}
        // As addresses, because the file that they come from names everything the teacher can do.
        loadFrom={LOAD_SHOW}
        planner={classAddress(classId)}
      />
    </>
  );
}

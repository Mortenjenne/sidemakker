import { loadClasses } from "../../../../server/classes";
import { database, inTime } from "../../../../server/database";
import { ClassDesk } from "../../_components/class-desk";
import { openingFailed } from "../../_lib/opening-failed";
import { visit } from "../../_lib/visit";
import { NewClass } from "./_components/new-class";

/** Where the teacher makes a class by pasting a list of names. */
export default async function NewClassPage() {
  const { teacherId, folded } = await visit();
  const classes = await inTime(loadClasses(database(), teacherId)).catch(openingFailed);
  return (
    <ClassDesk classes={classes} folded={folded} isNew>
      <NewClass />
    </ClassDesk>
  );
}

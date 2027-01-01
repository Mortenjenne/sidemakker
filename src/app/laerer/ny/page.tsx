import { cookies, headers } from "next/headers";
import { notFound } from "next/navigation";
import { loadClasses } from "../../../server/classes";
import { database, inTime } from "../../../server/database";
import { teacherFrom } from "../../../server/teacher";
import { ClassDesk } from "../class-desk";
import { openingFailed } from "../opening-failed";
import { SIDEBAR } from "../teacher-page";
import { NewClass } from "./new-class";

/** Where the teacher makes a class by pasting a list of names. */
export default async function NewClassPage() {
  const teacherId = await teacherFrom(await headers());
  if (teacherId === null) notFound();
  const folded = (await cookies()).get(SIDEBAR)?.value === "folded";
  const classes = await inTime(loadClasses(database(), teacherId)).catch(openingFailed);
  return (
    <ClassDesk classes={classes} folded={folded} isNew>
      <NewClass />
    </ClassDesk>
  );
}

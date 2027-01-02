import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { loadClasses } from "../../server/classes";
import { database, inTime } from "../../server/database";
import { ClassDesk } from "./_components/class-desk";
import { NoClasses } from "./_components/no-classes";
import { classAddress, LAST_CLASS } from "./_lib/addresses";
import { openingFailed } from "./_lib/opening-failed";
import { visit } from "./_lib/visit";

/** Leads on to the class that was open last, or to making the first one. */
export default async function TeacherPage() {
  const { teacherId, who, folded } = await visit();
  const classes = await inTime(loadClasses(database(), teacherId)).catch(openingFailed);
  const last = Number((await cookies()).get(LAST_CLASS)?.value);
  const first = classes.find(({ id }) => id === last) ?? classes[0];
  if (first) redirect(classAddress(first.id));
  return (
    <ClassDesk classes={classes} who={who} folded={folded}>
      <NoClasses />
    </ClassDesk>
  );
}

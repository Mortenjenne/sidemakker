import { randomUUID } from "node:crypto";
import { cookies, headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { loadClasses } from "../../server/classes";
import { database, inTime } from "../../server/database";
import { logFailure } from "../../server/log";
import { loadPlanner } from "../../server/planner";
import { isTeacher } from "../../server/teacher";
import { teacherTexts } from "../../texts/teacher";
import { seatDrawingStyles } from "../seat-drawing-styles";
import { ClassDesk } from "./class-desk";
import { Planner } from "./planner";
import { Students } from "./students";
import { classAddress, isClassNumber, LAST_CLASS, SIDEBAR, STUDENTS_TAB } from "./teacher-page";

export default async function TeacherPage({ searchParams }: PageProps<"/laerer">) {
  if ((await isTeacher(await headers())) !== true) notFound();
  const { klasse, fane } = await searchParams;
  if (klasse !== undefined && !isClassNumber(klasse)) notFound();
  if (fane !== undefined && fane !== STUDENTS_TAB) notFound();

  const preferences = await cookies();
  const folded = preferences.get(SIDEBAR)?.value === "folded";
  const classes = await inTime(loadClasses(database())).catch(openingFailed);
  if (klasse === undefined) {
    const last = Number(preferences.get(LAST_CLASS)?.value);
    const first = classes.find(({ id }) => id === last) ?? classes[0];
    if (first) redirect(classAddress(first.id, fane));
    return (
      <ClassDesk classes={classes} folded={folded}>
        <main>
          <h1>{teacherTexts.noClasses}</h1>
        </main>
      </ClassDesk>
    );
  }

  const active = classes.find(({ id }) => id === Number(klasse));
  if (!active) notFound();
  const planner = await inTime(loadPlanner(database(), active.id)).catch(openingFailed);
  if (!planner) notFound();

  return (
    <ClassDesk classes={classes} active={active} tab={fane} folded={folded}>
      {fane === STUDENTS_TAB ? (
        <Students students={planner.students} />
      ) : (
        <>
          <style>{seatDrawingStyles}</style>
          <Planner page={randomUUID()} {...planner} />
        </>
      )}
    </ClassDesk>
  );
}

function openingFailed(error: unknown): never {
  logFailure("Opening a class", error);
  throw new Error("The class could not be opened");
}

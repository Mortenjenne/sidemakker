import { randomUUID } from "node:crypto";
import { cookies, headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { loadClasses, loadRoster } from "../../server/classes";
import { database, inTime } from "../../server/database";
import { logFailure } from "../../server/log";
import { loadPlanner } from "../../server/planner";
import type { TeacherId } from "../../server/login";
import { teacherFrom } from "../../server/teacher";
import { seatDrawingStyles } from "../seat-drawing-styles";
import { ClassDesk } from "./class-desk";
import { NoClasses } from "./no-classes";
import { Planner } from "./planner";
import { Students } from "./students";
import { classAddress, isClassNumber, LAST_CLASS, SIDEBAR, STUDENTS_TAB } from "./teacher-page";

export default async function TeacherPage({ searchParams }: PageProps<"/laerer">) {
  const teacherId = await teacherFrom(await headers());
  if (teacherId === null) notFound();
  const { klasse, fane } = await searchParams;
  if (klasse !== undefined && !isClassNumber(klasse)) notFound();
  if (fane !== undefined && fane !== STUDENTS_TAB) notFound();

  const preferences = await cookies();
  const folded = preferences.get(SIDEBAR)?.value === "folded";
  if (klasse === undefined) {
    const classes = await inTime(loadClasses(database(), teacherId)).catch(openingFailed);
    const last = Number(preferences.get(LAST_CLASS)?.value);
    const first = classes.find(({ id }) => id === last) ?? classes[0];
    if (first) redirect(classAddress(first.id, fane));
    return (
      <ClassDesk classes={classes} folded={folded}>
        <NoClasses />
      </ClassDesk>
    );
  }

  const classId = Number(klasse);
  if (fane === STUDENTS_TAB) return openRoster(teacherId, classId, folded);

  const loaded = await inTime(loadPlanner(database(), teacherId, classId)).catch(openingFailed);
  if (!loaded) notFound();
  const { classes, ...planner } = loaded;
  const active = classes.find(({ id }) => id === classId);
  if (!active) notFound();
  return (
    <ClassDesk classes={classes} active={active} folded={folded}>
      <style>{seatDrawingStyles}</style>
      <Planner key={planner.classId} page={randomUUID()} {...planner} />
    </ClassDesk>
  );
}

async function openRoster(teacherId: TeacherId, classId: number, folded: boolean) {
  const roster = await inTime(loadRoster(database(), teacherId, classId)).catch(openingFailed);
  if (!roster) notFound();
  const active = roster.classes.find(({ id }) => id === classId);
  if (!active) notFound();
  return (
    <ClassDesk classes={roster.classes} active={active} tab={STUDENTS_TAB} folded={folded}>
      <Students students={roster.students} />
    </ClassDesk>
  );
}

function openingFailed(error: unknown): never {
  logFailure("Opening a class", error);
  throw new Error("The class could not be opened");
}

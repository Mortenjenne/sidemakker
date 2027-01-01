import { randomUUID } from "node:crypto";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { database, inTime } from "../../server/database";
import { logFailure } from "../../server/log";
import { loadPlanner } from "../../server/planner";
import { teacherFrom } from "../../server/teacher";
import { seatDrawingStyles } from "../seat-drawing-styles";
import { NoClasses } from "./no-classes";
import { Planner } from "./planner";
import { isClassNumber } from "./teacher-page";

/** The teacher's page. The proxy checks the login, and this makes sure that it did. */
export default async function TeacherPage({ searchParams }: PageProps<"/laerer">) {
  const teacherId = await teacherFrom(await headers());
  if (teacherId === null) notFound();
  const { klasse } = await searchParams;
  if (klasse !== undefined && !isClassNumber(klasse)) notFound();
  const chosen = klasse === undefined ? null : Number(klasse);
  const planner = await inTime(loadPlanner(database(), teacherId, chosen)).catch(
    (error: unknown) => {
      logFailure("Opening a class", error);
      throw new Error("The class could not be opened");
    },
  );
  if (!planner && chosen === null) return <NoClasses />;
  if (!planner) notFound();
  return (
    <>
      <style>{seatDrawingStyles}</style>
      <Planner key={planner.classId} page={randomUUID()} {...planner} />
    </>
  );
}

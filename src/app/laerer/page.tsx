import { randomUUID } from "node:crypto";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { database, inTime } from "../../server/database";
import { logFailure } from "../../server/log";
import { loadPlanner } from "../../server/planner";
import { isTeacher } from "../../server/teacher";
import { seatDrawingStyles } from "../seat-drawing-styles";
import { Planner } from "./planner";
import "./planner.css";

/** The teacher's page. The proxy asks for the password, and this makes sure that it did. */
export default async function TeacherPage({ searchParams }: PageProps<"/laerer">) {
  if (!(await isTeacher(await headers()))) notFound();
  const { klasse = "1" } = await searchParams;
  // Longer numbers than this don't fit in the database.
  if (typeof klasse !== "string" || !/^\d{1,9}$/.test(klasse)) notFound();
  const planner = await inTime(loadPlanner(database(), Number(klasse))).catch((error: unknown) => {
    logFailure("Opening a class", error);
    throw new Error("The class could not be opened");
  });
  if (!planner) notFound();
  return (
    <>
      <style>{seatDrawingStyles}</style>
      <Planner key={klasse} page={randomUUID()} {...planner} />
    </>
  );
}

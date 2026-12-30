import { randomUUID } from "node:crypto";
import { notFound } from "next/navigation";
import { database, inTime } from "../../server/database";
import { loadPlanner } from "../../server/planner";
import { seatDrawingStyles } from "../seat-drawing-styles";
import { Planner } from "./planner";
import "./planner.css";

/** The teacher's page. It has no login yet, so it must not go on the internet as it is. */
export default async function TeacherPage({ searchParams }: PageProps<"/laerer">) {
  const { klasse = "1" } = await searchParams;
  // Longer numbers than this don't fit in the database.
  if (typeof klasse !== "string" || !/^\d{1,9}$/.test(klasse)) notFound();
  const planner = await inTime(loadPlanner(database(), Number(klasse)));
  if (!planner) notFound();
  return (
    <>
      <style>{seatDrawingStyles}</style>
      <Planner key={klasse} page={randomUUID()} {...planner} />
    </>
  );
}

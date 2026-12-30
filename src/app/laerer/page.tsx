import { squareRoom } from "../../room/square-room";
import { findExampleClass } from "../../server/example-classes";
import { seatDrawingStyles } from "../seat-drawing-styles";
import { Planner } from "./planner";
import "./planner.css";

/** The teacher's page. It has no login yet, so it must not go on the internet as it is. */
export default async function TeacherPage({ searchParams }: PageProps<"/laerer">) {
  const { eksempel } = await searchParams;
  const { students, rules } = findExampleClass(eksempel);
  return (
    <>
      <style>{seatDrawingStyles}</style>
      <Planner
        students={students}
        rules={rules}
        room={squareRoom.room}
        tables={squareRoom.tables}
      />
    </>
  );
}

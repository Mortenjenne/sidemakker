"use client";

import { useState } from "react";
import type { Room, Spot } from "../../room/room";
import { arrange, type Arrangement } from "../../seating/arrange";
import { neighbours, type Rules, type StudentId } from "../../seating/pairs";
import { texts } from "../../texts";
import { SeatDrawing } from "../seat-drawing";
import { glide } from "./glide";

type Props = { students: StudentId[]; rules: Rules; room: Room; tables: Spot[] };
type Problem = Extract<Arrangement, { ok: false }>;

export function Planner({ students, rules, room, tables }: Props) {
  const [seats, setSeats] = useState<(StudentId | null)[]>(() =>
    Array(tables.length * 2).fill(null),
  );
  const [problem, setProblem] = useState<Problem | null>(null);
  const [presses, setPresses] = useState(0);

  const seated = new Set(seats.filter((student) => student !== null));
  const waiting = students.filter((student) => !seated.has(student));
  const isSeated = seated.size > 0;

  function seatEveryone() {
    setPresses(presses + 1);
    const result = arrange({ students, tables: tables.length, rules, previous: neighbours(seats) });
    if (!result.ok) return setProblem(result);
    glide(() => {
      setProblem(null);
      setSeats(result.seats);
    });
  }

  return (
    <main className="page planner">
      <header>
        <p className="brand">{texts.name}</p>
        <h1>{texts.planner.title}</h1>
      </header>

      <SeatDrawing
        room={room}
        tables={tables.map((spot, i) => ({
          ...spot,
          names: [seats[i * 2] ?? null, seats[i * 2 + 1] ?? null],
        }))}
      />

      <section className="class">
        <div className="answer">
          {problem ? (
            <p role="alert" key={presses}>
              {explain(problem, tables.length * 2, students.length)}
            </p>
          ) : (
            <p role="status">
              {/* New words for every press, so a screen reader reads them again when they are the same. */}
              <span key={presses}>
                {isSeated
                  ? describe(seats, students.length)
                  : texts.planner.waiting(waiting.length)}
              </span>
            </p>
          )}
        </div>
        {waiting.length > 0 && (
          <ul className="waiting">
            {waiting.map((student) => (
              <li key={student}>{student}</li>
            ))}
          </ul>
        )}
        <div className="bar">
          <button className="press" onClick={seatEveryone}>
            {isSeated ? texts.planner.again : texts.planner.seat}
          </button>
        </div>
      </section>
    </main>
  );
}

function explain(problem: Problem, seats: number, students: number): string {
  if (problem.reason === "rules") return texts.planner.impossible;
  return texts.planner.missing(problem.missing, seats, students);
}

function describe(seats: readonly (StudentId | null)[], students: number): string {
  const alone = seats.find((student, seat) => student !== null && !seats[seat ^ 1]);
  return alone ? texts.planner.seatedButOne(students, alone) : texts.planner.seated(students);
}

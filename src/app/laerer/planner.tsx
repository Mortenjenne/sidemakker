"use client";

import { useRef, useState } from "react";
import { arrange, type Arrangement } from "../../seating/arrange";
import { neighbours } from "../../seating/pairs";
import type { PlannerData, Seats } from "../../server/planner";
import { texts } from "../../texts";
import { SeatDrawing } from "../seat-drawing";
import { glide } from "./glide";
import { Publishing } from "./publishing";
import { savePlan as save } from "./save-plan";
import { useSaving } from "./use-saving";

type Problem = Extract<Arrangement, { ok: false }>;

export function Planner({
  classId,
  students,
  rules,
  room,
  tables,
  seats: savedSeats,
  published,
}: PlannerData) {
  const [seatsAtFirst] = useState<Seats>(() =>
    Array.from({ length: tables.length * 2 }, (_, i) => savedSeats[i] ?? null),
  );
  const [seats, setSeats] = useState(seatsAtFirst);
  const [problem, setProblem] = useState<Problem | null>(null);
  const { saving, savePlan, isSavedAlready } = useSaving(save);
  const newestSeats = useRef(seats);
  const mainButton = useRef<HTMLButtonElement>(null);
  const [presses, setPresses] = useState(0);

  const names = new Map(students.map(({ id, name }) => [id, name]));
  const nameAt = (seat: number) => names.get(seats[seat] ?? "") ?? null;
  const waiting = students.filter(({ id }) => !seats.includes(id));
  const isSeated = waiting.length < students.length;

  function seatEveryone() {
    setPresses(presses + 1);
    const result = arrange({
      students: students.map(({ id }) => id),
      tables: tables.length,
      rules,
      previous: neighbours(seats),
    });
    if (!result.ok) return setProblem(result);
    newestSeats.current = result.seats;
    glide(() => {
      setProblem(null);
      setSeats(result.seats);
    });
    void savePlan({ classId, seats: result.seats });
  }

  function trySavingAgain() {
    // This button disappears now, and the keyboard needs somewhere to be.
    mainButton.current?.focus();
    void savePlan({ classId, seats });
  }

  return (
    <main className="page planner">
      <header>
        <p className="brand">{texts.name}</p>
        <h1>{texts.planner.title}</h1>
      </header>

      <SeatDrawing
        room={room}
        tables={tables.map((spot, i) => ({ ...spot, names: [nameAt(i * 2), nameAt(i * 2 + 1)] }))}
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
                {waiting.length > 0
                  ? texts.planner.waiting(waiting.length)
                  : describe(tables.map((_, i) => [nameAt(i * 2), nameAt(i * 2 + 1)]))}
              </span>{" "}
              {isSeated && saving !== "failed" && (
                <span key={saving} className={saving}>
                  {texts.planner[saving]}
                </span>
              )}
            </p>
          )}
          {saving === "failed" && (
            <div className="failed" role="alert">
              <p>{texts.planner.failed}</p>
              <button className="press small" onClick={trySavingAgain}>
                {texts.planner.retry}
              </button>
            </div>
          )}
        </div>
        {isSeated && waiting.length === 0 && (
          <Publishing
            classId={classId}
            seats={seats}
            published={published}
            hasChanged={seats !== seatsAtFirst}
            onPublished={(done) => {
              if (done === newestSeats.current) isSavedAlready();
            }}
          />
        )}
        {waiting.length > 0 && (
          <ul className="waiting">
            {waiting.map(({ id, name }) => (
              <li key={id}>{name}</li>
            ))}
          </ul>
        )}
        <div className="bar">
          <button className="press" ref={mainButton} onClick={seatEveryone}>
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

function describe(tables: [string | null, string | null][]): string {
  const students = tables.flat().filter((name) => name !== null).length;
  const [left, right] = tables.find(([one, other]) => (one === null) !== (other === null)) ?? [];
  const alone = left ?? right;
  return alone ? texts.planner.seatedButOne(students, alone) : texts.planner.seated(students);
}

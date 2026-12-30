"use client";

import { useRef, useState } from "react";
import { arrange, type Arrangement } from "../../seating/arrange";
import { neighbours } from "../../seating/pairs";
import type { NewPlan, PlannerData, Seats } from "../../server/planner";
import { texts } from "../../texts";
import { SeatDrawing } from "../seat-drawing";
import { askServer } from "./ask-server";
import { glide } from "./glide";
import { useSaving } from "./use-saving";

type Problem = Extract<Arrangement, { ok: false }>;

/** `page` is a name for this opening of the page, so the server can put its saves in order. */
type Props = PlannerData & { page: string };

const save = async (plan: NewPlan) => (await askServer<true>("/laerer/gem", plan)) === true;

export function Planner({
  page,
  classId,
  students,
  rules,
  room,
  tables,
  seats: savedSeats,
}: Props) {
  const [seats, setSeats] = useState<Seats>(() =>
    Array.from({ length: tables.length * 2 }, (_, i) => savedSeats[i] ?? null),
  );
  const [problem, setProblem] = useState<Problem | null>(null);
  const { saving, savePlan } = useSaving(save);
  const saves = useRef(0);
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
    glide(() => {
      setProblem(null);
      setSeats(result.seats);
    });
    savePage(result.seats);
  }

  function savePage(newest: Seats) {
    void savePlan({ classId, seats: newest, turn: { page, number: ++saves.current } });
  }

  function trySavingAgain() {
    // This button disappears now, and the keyboard needs somewhere to be.
    mainButton.current?.focus();
    savePage(seats);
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
              <button className="press retry" onClick={trySavingAgain}>
                {texts.planner.retry}
              </button>
            </div>
          )}
        </div>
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

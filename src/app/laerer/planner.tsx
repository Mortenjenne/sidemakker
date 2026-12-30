"use client";

import { useRef, useState } from "react";
import { arrange, type Arrangement } from "../../seating/arrange";
import { neighbours } from "../../seating/pairs";
import type { NewPlan, PlannerData, Seats } from "../../server/planner";
import { teacherTexts, texts } from "../../texts/teacher";
import { SeatDrawing } from "../seat-drawing";
import { askServer } from "./ask-server";
import { glide } from "./glide";
import { Publishing } from "./publishing";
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
  published,
}: Props) {
  const [seatsAtFirst] = useState<Seats>(() =>
    Array.from({ length: tables.length * 2 }, (_, i) => savedSeats[i] ?? null),
  );
  const [seats, setSeats] = useState(seatsAtFirst);
  const [problem, setProblem] = useState<Problem | null>(null);
  const { saving, savePlan, isSavedAlready } = useSaving(save);
  const newestSeats = useRef(seats);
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
    newestSeats.current = result.seats;
    glide(() => {
      setProblem(null);
      setSeats(result.seats);
    });
    void savePlan(inOrder(result.seats));
  }

  /** The plan as it is sent, with its place in the order. */
  const inOrder = (newest: Seats): NewPlan => ({
    classId,
    seats: newest,
    turn: { page, number: ++saves.current },
  });

  function trySavingAgain() {
    // This button disappears now, and the keyboard needs somewhere to be.
    mainButton.current?.focus();
    void savePlan(inOrder(seats));
  }

  return (
    <main className="page planner">
      <header>
        <p className="brand">{texts.name}</p>
        <h1>{teacherTexts.title}</h1>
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
                  ? teacherTexts.waiting(waiting.length)
                  : describe(tables.map((_, i) => [nameAt(i * 2), nameAt(i * 2 + 1)]))}
              </span>{" "}
              {isSeated && saving !== "failed" && (
                <span key={saving} className={saving}>
                  {teacherTexts[saving]}
                </span>
              )}
            </p>
          )}
          {saving === "failed" && (
            <div className="failed" role="alert">
              <p>{teacherTexts.failed}</p>
              <button className="press small" onClick={trySavingAgain}>
                {teacherTexts.retry}
              </button>
            </div>
          )}
        </div>
        {isSeated && waiting.length === 0 && (
          <Publishing
            seats={seats}
            inOrder={inOrder}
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
            {isSeated ? teacherTexts.again : teacherTexts.seat}
          </button>
        </div>
      </section>
    </main>
  );
}

function explain(problem: Problem, seats: number, students: number): string {
  if (problem.reason === "rules") return teacherTexts.impossible;
  return teacherTexts.missing(problem.missing, seats, students);
}

function describe(tables: [string | null, string | null][]): string {
  const students = tables.flat().filter((name) => name !== null).length;
  const [left, right] = tables.find(([one, other]) => (one === null) !== (other === null)) ?? [];
  const alone = left ?? right;
  return alone ? teacherTexts.seatedButOne(students, alone) : teacherTexts.seated(students);
}

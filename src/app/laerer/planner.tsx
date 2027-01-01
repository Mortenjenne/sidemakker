"use client";

import { useRef } from "react";
import type { PlannerData } from "../../server/planner";
import { teacherTexts } from "../../texts/teacher";
import { SeatDrawing } from "../seat-drawing";
import { Answer } from "./answer";
import styles from "./planner.module.css";
import { Publishing } from "./publishing";
import { SeatButton } from "./seat-button";
import { TopBar } from "./top-bar";
import { usePlan } from "./use-plan";
import { WaitingList } from "./waiting-list";

/** `page` is a name for this opening of the page, so the server can put its saves in order. */
type Props = PlannerData & { page: string };

export function Planner({ page, ...data }: Props) {
  const { students, room, tables, published } = data;
  const plan = usePlan(data, page);
  const mainButton = useRef<HTMLButtonElement>(null);

  const names = new Map(students.map(({ id, name }) => [id, name]));
  const nameAt = (seat: number) => names.get(plan.seats[seat] ?? "") ?? null;
  const seated = tables.map((spot, i) => ({
    ...spot,
    names: [nameAt(i * 2), nameAt(i * 2 + 1)] as const,
  }));
  const waiting = students.filter(({ id }) => !plan.seats.includes(id));
  const isSeated = waiting.length < students.length;

  function saveAgain() {
    // The button for this disappears now, and the keyboard needs somewhere to be.
    mainButton.current?.focus();
    plan.saveAgain();
  }

  return (
    <main className={`page ${styles.planner}`}>
      <header>
        <TopBar />
        <h1>{teacherTexts.title}</h1>
      </header>

      <SeatDrawing room={room} tables={seated} />

      <section className={styles.class}>
        <Answer
          problem={plan.problem}
          presses={plan.presses}
          saving={plan.saving}
          classSize={students.length}
          withoutSeat={waiting.length}
          tables={seated}
          onSaveAgain={saveAgain}
        />
        {isSeated && waiting.length === 0 && (
          <Publishing
            seats={plan.seats}
            inOrder={plan.inOrder}
            published={published}
            hasChanged={plan.hasChanged}
            onPublished={plan.wasPublished}
          />
        )}
        {waiting.length > 0 && <WaitingList students={waiting} />}
        <SeatButton ref={mainButton} isSeated={isSeated} onPress={plan.seatEveryone} />
      </section>
    </main>
  );
}

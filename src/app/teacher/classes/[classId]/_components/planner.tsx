"use client";

import { useRef, type ComponentProps } from "react";
import { followsRules, type Rules } from "../../../../../seating/pairs";
import type { PlannerData } from "../../../../../server/planner";
import { teacherTexts } from "../../../../../texts/teacher";
import { SeatDrawing } from "../../../../_components/seat-drawing";
import { Notifications } from "../../../_components/notifications";
import { Answer } from "./answer";
import styles from "./planner.module.css";
import { Publishing } from "./publishing";
import { SeatButton } from "./seat-button";
import type { Plan } from "../_lib/plan";
import { usePlan } from "../_lib/use-plan";
import { WaitingList } from "./waiting-list";

/** `page` is a name for this opening of the page, so the server can put its saves in order. */
type Props = PlannerData & {
  page: string;
  /** Where the app is on the internet. Null if the server hasn't been told. */
  address: string | null;
};

/** On a phone the large button lies at the bottom of the screen. */
const ABOVE_THE_BUTTON = "calc(var(--target-large) + var(--space-l) + env(safe-area-inset-bottom))";

export function Planner({ page, address, ...data }: Props) {
  const { classId, students, room, published } = data;
  const plan = usePlan(data, page);
  const mainButton = useRef<HTMLButtonElement>(null);

  const seated = tablesWithNames(data, plan.seats);
  const waiting = students.filter(({ id }) => !plan.seats.includes(id));
  const isSeated = waiting.length < students.length;
  const canPublish = isSeated && waiting.length === 0;

  function saveAgain() {
    // The button for this disappears now, and the keyboard needs somewhere to be.
    mainButton.current?.focus();
    plan.saveAgain();
  }

  return (
    <>
      <main className={styles.planner}>
        <PlanDrawing room={room} tables={seated} />

        <div className={styles.class}>
          <Answer
            problem={plan.problem}
            presses={plan.presses}
            saving={plan.saving}
            classSize={students.length}
            withoutSeat={waiting.length}
            tables={seated}
            onSaveAgain={saveAgain}
          />
          <BrokenRules plan={plan} rules={data.rules} />
          <Publishing
            classId={classId}
            address={address}
            canPublish={canPublish}
            seats={plan.seats}
            publishPlan={plan.publishPlan}
            published={published}
            hasChanged={plan.hasChanged}
            onPublished={plan.wasPublished}
          />
          {waiting.length > 0 && <WaitingList students={waiting} />}
          <SeatButton
            ref={mainButton}
            isSeated={isSeated}
            secondary={canPublish}
            onPress={plan.seatEveryone}
          />
        </div>
      </main>
      <Notifications visibleToasts={1} mobileOffset={{ bottom: ABOVE_THE_BUTTON }} />
    </>
  );
}

/** Names nobody, because the class may be watching. After a try that failed, the answer says why instead. */
function BrokenRules({ plan, rules }: { plan: Plan; rules: Rules }) {
  if (plan.problem || followsRules(plan.seats, rules)) return null;
  return <p className={styles.broken}>{teacherTexts.breaksRules}</p>;
}

function tablesWithNames({ students, tables }: PlannerData, seats: PlannerData["seats"]) {
  const names = new Map(students.map(({ id, name }) => [id, name]));
  const nameAt = (seat: number) => names.get(seats[seat] ?? "") ?? null;
  return tables.map((spot, i) => ({
    ...spot,
    names: [nameAt(i * 2), nameAt(i * 2 + 1)] as const,
  }));
}

const metres = new Intl.NumberFormat("da-DK", { maximumFractionDigits: 2 });

function PlanDrawing({ room, tables }: ComponentProps<typeof SeatDrawing>) {
  const size = `${metres.format(room.width / 100)} × ${metres.format(room.depth / 100)} m`;
  return (
    <figure className={styles.room}>
      <figcaption className={styles.caption}>
        <h2>{teacherTexts.title}</h2>
        <span>{size}</span>
      </figcaption>
      <div className={styles.sheet}>
        <SeatDrawing room={room} tables={tables} />
      </div>
    </figure>
  );
}

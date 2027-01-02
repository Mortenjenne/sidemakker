"use client";

import { useRef, useState, type ComponentProps } from "react";
import { followsRules, type Rules, type Seats } from "../../../../../seating/pairs";
import type { PlannerData } from "../../../../../server/planner";
import { teacherTexts } from "../../../../../texts/teacher";
import { SeatDrawing } from "../../../../_components/seat-drawing";
import { Notifications } from "../../../_components/notifications";
import { Answer } from "./answer";
import styles from "./planner.module.css";
import { Publishing } from "./publishing";
import { SeatButton } from "./seat-button";
import { SolveRules } from "./solve-rules";
import { tellProblem } from "../_lib/tell-problem";
import { usePlan } from "../_lib/use-plan";
import { useRules } from "../_lib/use-rules";
import { WaitingList } from "./waiting-list";

/** `page` is a name for this opening of the page, so the server can put its saves in order. */
type Props = PlannerData & {
  page: string;
  /** Where the app is on the internet. Null if the server hasn't been told. */
  address: string | null;
};

/** On a phone the large button lies at the bottom of the screen. */
const ABOVE_THE_BUTTON = "calc(var(--target-large) + var(--space-l) + env(safe-area-inset-bottom))";

/** The plan, and the rules that everyone is seated by. */
function useSeating(data: PlannerData, page: string) {
  const rules = useRules(data.classId, data.students, data.rules);
  const plan = usePlan({ ...data, rules: rules.rules }, page);
  const [isSolving, setSolving] = useState(false);
  const mainButton = useRef<HTMLButtonElement>(null);
  const { seats } = plan;
  const seatEveryone = () =>
    tellProblem(plan.seatEveryone(), seats.length, data.students.length, () => setSolving(true));
  const waiting = data.students.filter(({ id }) => !seats.includes(id));
  const isSeated = waiting.length < data.students.length;
  function stopSolving() {
    setSolving(false);
    // The message that opened the box is gone, and the keyboard needs somewhere to be.
    mainButton.current?.focus();
  }
  return { rules, plan, waiting, isSeated, seatEveryone, isSolving, stopSolving, mainButton };
}

export function Planner({ page, address, ...data }: Props) {
  const seating = useSeating(data, page);
  const { rules, plan, isSeated, seatEveryone, isSolving, stopSolving } = seating;
  const tables = tablesWithNames(data, plan.seats);

  return (
    <>
      <main className={styles.planner}>
        <PlanDrawing room={data.room} tables={tables} />
        <ClassPanel data={data} address={address} seating={seating} tables={tables} />
      </main>
      {isSolving && (
        <SolveRules
          students={data.students}
          rules={rules}
          seat={isSeated ? teacherTexts.again : teacherTexts.seat}
          onSeat={seatEveryone}
          onClose={stopSolving}
        />
      )}
      <Notifications visibleToasts={1} mobileOffset={{ bottom: ABOVE_THE_BUTTON }} />
    </>
  );
}

type PanelProps = Pick<Props, "address"> & {
  data: PlannerData;
  seating: ReturnType<typeof useSeating>;
  tables: ReturnType<typeof tablesWithNames>;
};

/** Beside the drawing: how it went, and what the teacher can do. */
function ClassPanel({ data, address, seating, tables }: PanelProps) {
  const { rules, plan, waiting, isSeated, seatEveryone, mainButton } = seating;
  const canPublish = isSeated && waiting.length === 0;

  function saveAgain() {
    // The button for this disappears now, and the keyboard needs somewhere to be.
    mainButton.current?.focus();
    plan.saveAgain();
  }

  return (
    <div className={styles.class}>
      <Answer
        presses={plan.presses}
        saving={plan.saving}
        classSize={data.students.length}
        withoutSeat={waiting.length}
        tables={tables}
        onSaveAgain={saveAgain}
      />
      <BrokenRules seats={plan.seats} rules={rules.rules} />
      <Publishing
        classId={data.classId}
        address={address}
        canPublish={canPublish}
        seats={plan.seats}
        publishPlan={plan.publishPlan}
        published={data.published}
        hasChanged={plan.hasChanged}
        onPublished={plan.wasPublished}
      />
      {waiting.length > 0 && <WaitingList students={waiting} />}
      <SeatButton
        ref={mainButton}
        isSeated={isSeated}
        secondary={canPublish}
        onPress={seatEveryone}
      />
    </div>
  );
}

/** Names nobody, because the class may be watching. */
function BrokenRules({ seats, rules }: { seats: Seats; rules: Rules }) {
  if (followsRules(seats, rules)) return null;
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

"use client";

import { useRef, useState, type Ref } from "react";
import type { PlannerData } from "../../../../../server/planner";
import { teacherTexts } from "../../../../../texts/teacher";
import { DeskIcon } from "../../../_components/desk-icon";
import { Notifications } from "../../../_components/notifications";
import { ActionBar } from "./action-bar";
import { Answer } from "./answer";
import { PlanDrawing, type TableWithNames } from "./plan-drawing";
import styles from "./planner.module.css";
import { Publishing } from "./publishing";
import { SaveFailed } from "./save-failed";
import { SolveRules } from "./solve-rules";
import { TablesDrawing } from "./tables-drawing";
import { ReloadRoom, TableRemovalQuestion, TablesPanel } from "./tables-panel";
import { tellProblem } from "../_lib/tell-problem";
import { steer } from "../_lib/steer";
import { useArranging } from "../_lib/use-arranging";
import { usePlan } from "../_lib/use-plan";
import { useRules } from "../_lib/use-rules";
import { useMovingTables } from "../_lib/use-moving-tables";
import type { TableMode } from "../_lib/use-table-mode";
import { useTables } from "../_lib/use-tables";
import { WaitingList } from "./waiting-list";

/** `page` is a name for this opening of the page, so the server can put its saves in order. */
type Props = PlannerData & {
  page: string;
  /** Where the app is on the internet. Null if the server hasn't been told. */
  address: string | null;
};

/**
 * The large button lies at the bottom of the screen, and a message stays as long as the mouse is on it.
 * So it must not cover the button that the teacher needs to press again.
 */
const ABOVE_THE_BUTTON = {
  bottom: "calc(var(--target-large) + var(--space-l) + env(safe-area-inset-bottom))",
};

/** The plan, and the rules that everyone is seated by. */
function useSeating(data: PlannerData, page: string) {
  const rules = useRules(data.classId, data.students, data.rules);
  const standing = useTables(data);
  const plan = usePlan({ ...data, rules: rules.rules }, page, standing);
  const arranging = useArranging(plan, data.students);
  const [isSolving, setSolving] = useState(false);
  const mainButton = useRef<HTMLButtonElement>(null);
  const { seats } = plan;
  function seatEveryone() {
    arranging.stopDrag();
    const problem = plan.seatEveryone();
    tellProblem(problem, seats.length, data.students.length, () => setSolving(true));
  }
  const waiting = data.students.filter(({ id }) => !seats.includes(id));
  const isSeated = waiting.length < data.students.length;
  function stopSolving() {
    setSolving(false);
    // The message that opened the box is gone, and the keyboard needs somewhere to be.
    mainButton.current?.focus();
  }
  return {
    rules,
    standing,
    plan,
    arranging,
    waiting,
    isSeated,
    seatEveryone,
    isSolving,
    stopSolving,
    mainButton,
  };
}

export function Planner({ page, address, ...data }: Props) {
  const seating = useSeating(data, page);
  const { rules, standing, plan, arranging, isSeated, seatEveryone, isSolving } = seating;
  const edits = useMovingTables(data.classId, data.room, seating);
  const { mode, onUndo, onMoveTables, isBusy } = edits;
  const { lifted, news } = arranging;
  const tables = tablesWithNames(data.students, standing.spots, plan.seats);

  return (
    <>
      {standing.isStale && <ReloadRoom />}
      <main
        ref={arranging.area}
        className={styles.planner}
        onKeyDown={(event) => !isBusy && (mode.onKey(event) || steer(event))}
      >
        {mode.isOn ? (
          <TablesDrawing {...{ tables, mode, onUndo }} room={data.room} canMove={!isBusy} />
        ) : (
          <PlanDrawing
            {...{ tables, arranging, onUndo }}
            room={data.room}
            seats={plan.seats}
            rules={rules.rules}
          />
        )}
        {mode.isOn && <TablesPanel {...{ tables, standing, edits }} />}
        <ClassPanel {...{ data, address, seating, tables, mode, onMoveTables, isBusy }} />
        <p className={styles.news} aria-live="polite">
          <span key={news.count}>{news.text}</span>
        </p>
        {lifted && <Flying ref={arranging.flying} name={arranging.nameOf(lifted.student)} />}
      </main>
      <TableRemovalQuestion edits={edits} />
      {isSolving && (
        <SolveRules
          students={data.students}
          rules={rules}
          lockedSeats={plan.lockedSeats}
          onUnlock={() => plan.change({ type: "unlock everyone" })}
          seat={isSeated ? teacherTexts.again : teacherTexts.seat}
          onSeat={seatEveryone}
          onClose={seating.stopSolving}
        />
      )}
      <Notifications visibleToasts={1} offset={ABOVE_THE_BUTTON} mobileOffset={ABOVE_THE_BUTTON} />
    </>
  );
}

/** The name that follows the pointer. In the top layer, so nothing it passes can cut it off. */
function Flying({ ref, name }: { ref: Ref<HTMLDivElement>; name: string }) {
  return (
    <div ref={ref} className={styles.flying} popover="manual" aria-hidden>
      <div className={styles.tag}>
        <span data-glides>{name}</span>
      </div>
    </div>
  );
}

type PanelProps = Pick<Props, "address"> & {
  data: PlannerData;
  seating: ReturnType<typeof useSeating>;
  tables: TableWithNames[];
  mode: TableMode;
  /** Null while the plan is being published. */
  onMoveTables: (() => void) | null;
  isBusy: boolean;
};

/** Beside the drawing: how it went, and what the teacher can do. */
function ClassPanel(props: PanelProps) {
  const { data, address, seating, tables, mode, onMoveTables, isBusy } = props;
  const { standing, plan, arranging, waiting, isSeated, seatEveryone, mainButton } = seating;
  const canPublish = isSeated && waiting.length === 0 && !isBusy;

  function saveAgain() {
    // The button for this disappears now, and the keyboard needs somewhere to be.
    mainButton.current?.focus();
    plan.saveAgain();
  }

  return (
    <div className={styles.class} hidden={mode.isOn}>
      <MoveTables ref={mode.opener} onOpen={onMoveTables} />
      <Answer
        presses={plan.presses}
        saving={plan.saving}
        classSize={data.students.length}
        withoutSeat={waiting.length}
        tables={tables}
        onSaveAgain={saveAgain}
      />
      {!mode.isOn && standing.saving === "failed" && (
        <SaveFailed
          text={teacherTexts.tables.failed}
          onSaveAgain={() => void standing.saveWaiting()}
        />
      )}
      <p className={styles.hint}>{teacherTexts.moving.how}</p>
      {waiting.length > 0 && <WaitingList students={waiting} arranging={arranging} />}
      <Publishing
        classId={data.classId}
        address={address}
        canPublish={canPublish}
        seats={plan.seats}
        tables={standing.spots}
        publishPlan={plan.publishPlan}
        published={data.published}
      />
      <ActionBar
        ref={mainButton}
        {...{ isSeated, arranging }}
        secondary={canPublish}
        onSeatEveryone={seatEveryone}
        hasSeat={!waiting.some(({ id }) => id === arranging.chosen)}
        onDone={() => mainButton.current?.focus()}
      />
    </div>
  );
}

/** To where the tables are moved. On a phone it is right below the room. */
function MoveTables({ ref, onOpen }: { ref: Ref<HTMLButtonElement>; onOpen: (() => void) | null }) {
  return (
    <button
      ref={ref}
      className={`press workspace-action secondary ${styles.moveTables}`}
      aria-disabled={onOpen === null}
      onClick={() => onOpen?.()}
    >
      <DeskIcon name="tables" />
      {teacherTexts.tables.open}
    </button>
  );
}

function tablesWithNames(
  students: PlannerData["students"],
  tables: PlannerData["tables"],
  seats: PlannerData["seats"],
): TableWithNames[] {
  const names = new Map(students.map(({ id, name }) => [id, name]));
  const nameAt = (seat: number) => names.get(seats[seat] ?? "") ?? null;
  return tables.map((spot, i) => ({
    ...spot,
    names: [nameAt(i * 2), nameAt(i * 2 + 1)] as const,
  }));
}

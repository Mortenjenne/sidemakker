import { useRef } from "react";
import type { StudentId } from "../../../../../seating/pairs";
import type { Student } from "../../../../../server/planner";
import { teacherTexts } from "../../../../../texts/teacher";
import { BY_HAND, glide } from "./glide";
import { useChosen } from "./use-chosen";
import { useDrag } from "./use-drag";
import type { usePlan } from "./use-plan";
import { useUndoKey } from "./use-undo-key";

const texts = teacherTexts.moving;

export type Arranging = ReturnType<typeof useArranging>;

/** Moving students by hand: by tapping a name and then a seat, with the keyboard, or by dragging. */
export function useArranging(plan: ReturnType<typeof usePlan>, students: Student[]) {
  const area = useRef<HTMLElement>(null);
  const nameOf = (wanted: StudentId | null) => students.find(({ id }) => id === wanted)?.name ?? "";
  const choosing = useChosen(nameOf);
  const { chosen, choose, cancel, forget, news, tell } = choosing;
  const { lifted, flying, stopDrag } = useDrag(area, {
    onDrop: (student, seat, putDown) => {
      const isBack = seat === null || plan.seats[seat] === student;
      if (!isBack) return move(student, seat, putDown);
      glide(putDown, BY_HAND);
      // A press that slipped a little is still a press, when it is the second one.
      if (seat !== null && chosen !== null) pressSeat(seat);
      else forget();
    },
    onTap: (student) => {
      const seat = plan.seats.indexOf(student);
      if (seat < 0) pressWaiting(student);
      else pressSeat(seat);
    },
  });

  function move(student: StudentId, seat: number, putDown = () => {}) {
    const other = plan.seats[seat] ?? null;
    const isSwap = other !== null && plan.seats.includes(student);
    plan.change({ type: "move", student, to: seat }, () => {
      putDown();
      forget();
    });
    tell(newsOfMove(nameOf(student), nameOf(other), seat, isSwap));
  }

  /** A seat, or the name on it. */
  function pressSeat(seat: number) {
    const sitting = plan.seats[seat] ?? null;
    if (chosen === null) return sitting === null ? undefined : choose(sitting);
    return sitting === chosen ? cancel() : move(chosen, seat);
  }

  const pressWaiting = (student: StudentId) => (student === chosen ? cancel() : choose(student));

  function takeOff() {
    if (chosen === null) return;
    plan.change({ type: "take off", student: chosen }, forget);
    tell(texts.waits(nameOf(chosen)));
  }

  function undo() {
    if (!plan.canUndo) return;
    stopDrag();
    plan.change({ type: "undo" }, forget);
    tell(texts.undone);
  }

  useUndoKey(undo);

  const buttons = { pressSeat, pressWaiting, cancel, takeOff, undo };
  const locks = locking(plan, choosing, nameOf);
  return { area, chosen, lifted, flying, news, nameOf, stopDrag, ...locks, ...buttons };
}

/** `other` is whoever sat there, or an empty text. */
function newsOfMove(name: string, other: string, seat: number, isSwap: boolean): string {
  if (isSwap) return texts.swapped(name, other);
  const moved = texts.moved(name, Math.floor(seat / 2) + 1);
  return other ? `${moved} ${texts.waits(other)}` : moved;
}

/** Who is locked, and the button that locks or unlocks the one who is chosen. */
function locking(
  { locked, change }: ReturnType<typeof usePlan>,
  { chosen, forget, tell }: ReturnType<typeof useChosen>,
  nameOf: (student: StudentId) => string,
) {
  const isLocked = (student: StudentId) => locked.includes(student);

  /** Nobody is chosen afterwards, or the next name that is pressed would swap with this one. */
  function toggleLock() {
    if (chosen === null) return;
    const wasLocked = isLocked(chosen);
    change({ type: wasLocked ? "unlock" : "lock", student: chosen }, forget);
    tell(wasLocked ? texts.isUnlocked(nameOf(chosen)) : texts.isLocked(nameOf(chosen)));
  }

  return { isLocked, toggleLock };
}

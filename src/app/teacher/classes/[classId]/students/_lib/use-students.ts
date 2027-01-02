import { useRef, useState } from "react";
import { toast } from "sonner";
import { byStudentName, MOST_STUDENTS } from "../../../../../../names/names";
import type { Student } from "../../../../../../server/planner";
import type { Removed } from "../../../../../../server/students";
import { teacherTexts } from "../../../../../../texts/teacher";
import {
  ADD_STUDENT,
  REMOVE_STUDENT,
  RENAME_STUDENT,
  RESTORE_STUDENT,
} from "../../../../_lib/addresses";
import { askServer } from "../../../../_lib/ask-server";
import { withRulesOf } from "./removed";

const texts = teacherTexts.students;

/** Long enough to read the message and reach the button, also with the keyboard. */
const TIME_TO_UNDO = 10_000;

/** And long enough to change another name first. */
const TIME_TO_CORRECT = 60_000;

/**
 * Null is the server's no. The list on the screen can be older than the class, so the server has the
 * last word on a name.
 */
type Refusal = "alike" | "full" | "no answer" | null;
const whyNot = (refusal: Refusal) => {
  if (refusal === "no answer") return texts.noAnswer;
  if (refusal === "alike") return texts.taken;
  return refusal === "full" ? teacherTexts.newClass.tooMany(MOST_STUDENTS) : texts.changed;
};

type Change = (before: Student[]) => Student[];

/** Both are sorted by name. */
const isSameList = (some: Student[], others: Student[]) =>
  some.length === others.length &&
  some.every(({ id, name }, i) => id === others[i]?.id && name === others[i]?.name);

/** The students in a class, and what the teacher can do with them. Each change is saved at once. */
export function useStudents(classId: number, atFirst: Student[]) {
  const [students, setStudents] = useState(atFirst);
  // A removal that is undone, or a name that is put back, is not a change to the students' eyes.
  const hasChanged = !isSameList(students, atFirst);

  const change = (work: Change) => setStudents((before) => work(before).toSorted(byStudentName));

  /** Gives what is wrong, or null when it is done. */
  async function add(name: string): Promise<string | null> {
    const added = await askServer<{ id: string } | "alike" | "full">(ADD_STUDENT, {
      classId,
      name,
    });
    if (added === null || typeof added === "string") return whyNot(added);
    change((before) => [...before, { id: added.id, name }]);
    return null;
  }

  /** Gives what is wrong, or null when it is done. */
  async function rename(studentId: string, name: string): Promise<string | null> {
    const answer = await askServer<true | "alike">(RENAME_STUDENT, { classId, studentId, name });
    if (answer !== true) return whyNot(answer);
    change((before) => before.map((each) => (each.id === studentId ? { ...each, name } : each)));
    return null;
  }

  const remove = useRemoval(classId, change);
  return { students, hasChanged, add, rename, remove };
}

/**
 * A message with a button that brings a student back. The button goes away when it is pressed. If it
 * goes with the keyboard in it, Sonner takes the keyboard back to where it was before when the next
 * message goes, which can be in the middle of what is being written then. So it is let go of first.
 */
function offer(
  show: typeof toast.error,
  text: string,
  label: string,
  duration: number,
  bringBack: () => void,
) {
  const onClick = () => {
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    bringBack();
  };
  show(text, { duration, action: { label, onClick } });
}

/** Removes a student, and offers to undo it for a while. */
function useRemoval(classId: number, change: (work: Change) => void) {
  const leaving = useRef(new Set<string>());
  /** Everyone who has been removed here. They stay on it, because of the rules they share. */
  const gone = useRef(new Map<string, Removed>());

  async function undo(removed: Removed) {
    const { student } = removed;
    const answer = await askServer<true | "alike" | "full">(RESTORE_STUDENT, {
      classId,
      ...withRulesOf(gone.current.values(), removed),
    });
    if (answer === true) {
      change((before) => [...before.filter(({ id }) => id !== student.id), student]);
      toast.success(texts.isBack(student.name));
      return;
    }
    if (answer === null) return void toast.error(whyNot(answer));
    // Only this page knows the seat and the rules, so they must not be lost.
    const why = {
      "no answer": texts.undoFailed(student.name),
      alike: texts.undoTaken(student.name),
      full: whyNot("full"),
    };
    offer(toast.error, why[answer], texts.tryAgain, TIME_TO_CORRECT, () => void undo(removed));
  }

  /** True when the student is gone. */
  async function remove(studentId: string): Promise<boolean> {
    // A second press while the first is on its way would say that it went wrong.
    if (leaving.current.has(studentId)) return false;
    leaving.current.add(studentId);
    const removed = await askServer<Removed>(REMOVE_STUDENT, { classId, studentId });
    leaving.current.delete(studentId);
    if (removed === null || removed === "no answer") {
      toast.error(whyNot(removed));
      return false;
    }
    gone.current.set(studentId, removed);
    change((before) => before.filter(({ id }) => id !== studentId));
    const text = texts.removed(removed.student.name);
    offer(toast, text, texts.undo, TIME_TO_UNDO, () => void undo(removed));
    return true;
  }

  return remove;
}

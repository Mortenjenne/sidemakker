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

const texts = teacherTexts.students;

/** Long enough to read the message and reach the button, also with the keyboard. */
const TIME_TO_UNDO = 10_000;

/** The list on the screen can be older than the class, so the server has the last word on a name. */
type Refusal = "alike" | "full" | "no answer" | null;
const whyNot = (refusal: Refusal) => {
  if (refusal === "no answer") return texts.noAnswer;
  return refusal === "full" ? teacherTexts.newClass.tooMany(MOST_STUDENTS) : texts.changed;
};

type Change = (before: Student[]) => Student[];

/** The students in a class, and what the teacher can do with them. Each change is saved at once. */
export function useStudents(classId: number, atFirst: Student[]) {
  const [students, setStudents] = useState(atFirst);
  const [hasChanged, setChanged] = useState(false);

  function change(work: Change) {
    setStudents((before) => work(before).toSorted(byStudentName));
    setChanged(true);
  }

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

/** Removes a student, and offers to undo it for a while. */
function useRemoval(classId: number, change: (work: Change) => void) {
  const leaving = useRef(new Set<string>());

  async function undo(removed: Removed) {
    const { student } = removed;
    const answer = await askServer<true | "alike" | "full">(RESTORE_STUDENT, {
      classId,
      ...removed,
    });
    if (answer === true) {
      change((before) => [...before.filter(({ id }) => id !== student.id), student]);
      toast.success(texts.isBack(student.name));
    } else if (answer === "no answer") {
      toast.error(texts.undoFailed(student.name), {
        duration: TIME_TO_UNDO,
        action: { label: texts.tryAgain, onClick: () => void undo(removed) },
      });
    } else toast.error(whyNot(answer));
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
    change((before) => before.filter(({ id }) => id !== studentId));
    toast(texts.removed(removed.student.name), {
      duration: TIME_TO_UNDO,
      action: { label: texts.undo, onClick: () => void undo(removed) },
    });
    return true;
  }

  return remove;
}

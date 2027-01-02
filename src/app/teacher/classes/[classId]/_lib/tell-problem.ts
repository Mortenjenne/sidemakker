import { toast } from "sonner";
import type { Arrangement } from "../../../../../seating/arrange";
import { teacherTexts } from "../../../../../texts/teacher";

/** Why nobody was moved. */
export type Problem = Extract<Arrangement, { ok: false }> | { ok: false; reason: "locked" };

const TIME_TO_READ = 10_000;
let shown: string | number | undefined;

/** Takes the message away, when it is no longer about what is on the screen. */
export function forgetProblem() {
  if (shown !== undefined) toast.dismiss(shown);
  shown = undefined;
}

/** Says why nobody was moved, without naming anyone. Takes the message away when it went well. */
export function tellProblem(
  problem: Problem | null,
  seats: number,
  students: number,
  onWhy: () => void,
) {
  // A new message each time: one that is sliding away would take its new text with it.
  forgetProblem();
  if (!problem) return;
  if (problem.reason === "seats") {
    const text = teacherTexts.missing(problem.missing, seats, students);
    shown = toast.error(text, { duration: TIME_TO_READ });
    return;
  }
  if (problem.reason === "locked") {
    shown = toast.error(teacherTexts.moving.allLocked, { duration: TIME_TO_READ });
    return;
  }
  shown = toast.error(teacherTexts.impossible, {
    duration: TIME_TO_READ,
    action: { label: teacherTexts.seeWhy, onClick: onWhy },
  });
}

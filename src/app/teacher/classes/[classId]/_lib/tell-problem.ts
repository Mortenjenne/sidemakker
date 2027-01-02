import { toast } from "sonner";
import type { Arrangement } from "../../../../../seating/arrange";
import { teacherTexts } from "../../../../../texts/teacher";

/** Why nobody was moved. */
export type Problem = Extract<Arrangement, { ok: false }>;

const ONE_MESSAGE = { id: "seating" };
const TIME_TO_READ = 10_000;

/** Says why nobody was moved, without naming anyone. Takes the message away when it went well. */
export function tellProblem(
  problem: Problem | null,
  seats: number,
  students: number,
  onWhy: () => void,
) {
  if (!problem) return void toast.dismiss(ONE_MESSAGE.id);
  if (problem.reason === "seats") {
    const text = teacherTexts.missing(problem.missing, seats, students);
    return void toast.error(text, { ...ONE_MESSAGE, duration: TIME_TO_READ, action: undefined });
  }
  toast.error(teacherTexts.impossible, {
    ...ONE_MESSAGE,
    duration: TIME_TO_READ,
    action: { label: teacherTexts.seeWhy, onClick: onWhy },
  });
}

import { useRef, useState } from "react";
import { toast } from "sonner";
import { isSameClassName, readClassName } from "../../../names/names";
import type { ClassSummary } from "../../../server/classes";
import { teacherTexts } from "../../../texts/teacher";
import { DELETE_CLASS } from "./addresses";
import { askServer } from "./ask-server";
import { leaveDeleted } from "./leaving";

const texts = teacherTexts.deletion;

/** Null is the server's no. It knows the class, so it has the last word on the name too. */
function whyNot(answer: "other name" | "no answer" | null): string {
  if (answer === "no answer") return texts.noAnswer;
  return answer === null ? texts.refused : texts.otherName;
}

/** Deletes the class that is open, when the teacher has written its name. */
export function useDeletion({ id, name }: ClassSummary) {
  const [isAsking, setAsking] = useState(false);
  /** The same, for the answer that comes later. */
  const isOpen = useRef(false);
  const [isWaiting, setWaiting] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  /** Tells if the name was another one, so it has to be written again. */
  async function remove(typed: string): Promise<"other name" | void> {
    if (isWaiting) return;
    setProblem(null);
    const answer = isSameClassName(typed, name) ? await send(typed) : "other name";
    if (answer === true) return leaveDeleted(name);
    setWaiting(false);
    // The question may have been closed while it was on its way.
    if (isOpen.current) setProblem(whyNot(answer));
    else toast.error(whyNot(answer));
    if (answer === "other name") return answer;
  }

  function send(typed: string) {
    setWaiting(true);
    const question = { classId: id, className: readClassName(typed) };
    return askServer<true | "other name">(DELETE_CLASS, question);
  }

  function show(open: boolean) {
    isOpen.current = open;
    setAsking(open);
    if (open) setProblem(null);
  }

  return { isAsking, isWaiting, problem, show, remove };
}

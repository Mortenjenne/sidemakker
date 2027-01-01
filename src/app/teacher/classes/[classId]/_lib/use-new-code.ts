import { useState } from "react";
import { toast } from "sonner";
import { teacherTexts } from "../../../../../texts/teacher";
import { REPLACE_CODE } from "../../../_lib/addresses";
import { askServer } from "../../../_lib/ask-server";

type Attempt = "none" | "on its way" | "refused" | "unknown";

/** Gives the class another code. Without an answer, nobody knows if the code on the screen works. */
export function useNewCode(classId: number, code: string, onReplaced: (code: string) => void) {
  const [attempt, setAttempt] = useState<Attempt>("none");

  /** True if it went well. Asking again after a lost answer gives the code that was made then. */
  async function replace(): Promise<boolean> {
    if (attempt === "on its way") return false;
    setAttempt("on its way");
    const answer = await askServer<string>(REPLACE_CODE, { classId, code });
    if (answer === null || answer === "no answer") {
      setAttempt(answer === null ? "refused" : "unknown");
      return false;
    }
    setAttempt("none");
    onReplaced(answer);
    toast.success(teacherTexts.share.replaced, { id: "publication" });
    return true;
  }

  return { attempt, replace };
}

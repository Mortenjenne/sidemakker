import { useState } from "react";
import { toast } from "sonner";
import { teacherTexts } from "../../../../../texts/teacher";
import { REPLACE_CODE } from "../../../_lib/addresses";
import { askServer } from "../../../_lib/ask-server";

const texts = teacherTexts.share;

export type NewCode = ReturnType<typeof useNewCode>;

/** Gives the class another code. */
export function useNewCode(
  classId: number,
  code: string | null,
  onReplaced: (code: string) => void,
) {
  const [isWaiting, setWaiting] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  /** After a lost answer nobody knows if the code on the screen works, also if the next one is a no. */
  const [isUncertain, setUncertain] = useState(false);

  /** True if it went well. Asking again after a lost answer gives the code that was made then. */
  async function replace(): Promise<boolean> {
    if (isWaiting) return false;
    setWaiting(true);
    setProblem(null);
    const answer = await askServer<string>(REPLACE_CODE, { classId, code });
    setWaiting(false);
    if (answer === "no answer") {
      setUncertain(true);
      setProblem(texts.noAnswer);
      return false;
    }
    if (answer === null) {
      setProblem(isUncertain ? texts.uncertain : texts.refused);
      return false;
    }
    setUncertain(false);
    onReplaced(answer);
    toast.success(texts.replaced, { id: "publication" });
    return true;
  }

  /** Publishing tells which code the class has, so any doubt about it is over. */
  function settle() {
    setUncertain(false);
    setProblem(null);
  }

  return {
    isWaiting,
    problem,
    isUncertain,
    replace,
    settle,
    forgetProblem: () => setProblem(null),
  };
}

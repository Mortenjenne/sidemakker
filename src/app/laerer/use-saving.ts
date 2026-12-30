import { useEffect, useRef, useState } from "react";

export type Saving = "saved" | "saving" | "failed";

const PATIENCE = 10_000;

/** Saves the newest plan and tells how it went. `save` answers false, or fails, if it couldn't. */
export function useSaving<Plan>(save: (plan: Plan) => Promise<boolean>) {
  const [saving, setSaving] = useState<Saving>("saved");
  const newest = useRef<Plan>(null);
  const isBusy = useRef(false);

  // The browser asks before the page is closed with a plan that isn't saved.
  useEffect(() => {
    if (saving === "saved") return;
    const ask = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", ask);
    return () => window.removeEventListener("beforeunload", ask);
  }, [saving]);

  async function isSavedInTime(plan: Plan): Promise<boolean> {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const tooLate = new Promise<boolean>((resolve) => {
      timer = setTimeout(() => resolve(false), PATIENCE);
    });
    const answer = await Promise.race([save(plan), tooLate]).catch(() => false);
    clearTimeout(timer);
    return answer;
  }

  /** One save at a time. Plans that are replaced while waiting are never sent. */
  async function savePlan(plan: Plan) {
    newest.current = plan;
    setSaving("saving");
    if (isBusy.current) return;
    isBusy.current = true;
    let sent: Plan;
    let isSaved: boolean;
    do {
      sent = newest.current;
      isSaved = await isSavedInTime(sent);
    } while (newest.current !== sent);
    isBusy.current = false;
    setSaving(isSaved ? "saved" : "failed");
  }

  return { saving, savePlan };
}

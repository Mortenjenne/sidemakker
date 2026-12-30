import { useEffect, useRef, useState } from "react";
import { inTime } from "./in-time";

export type Saving = "saved" | "saving" | "failed";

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
      isSaved = (await inTime(save(sent))) === true;
    } while (newest.current !== sent);
    isBusy.current = false;
    setSaving(isSaved ? "saved" : "failed");
  }

  /** The newest plan was saved in another way. A save that is still on its way tells for itself. */
  function isSavedAlready() {
    if (!isBusy.current) setSaving("saved");
  }

  return { saving, savePlan, isSavedAlready };
}

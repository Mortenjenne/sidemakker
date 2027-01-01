import { useEffect, useRef, useState } from "react";
import { askBeforeLeaving } from "../../../_lib/leaving";

export type Saving = "saved" | "saving" | "failed";

/** Saves the newest plan and tells how it went. `save` answers false if it couldn't. */
export function useSaving<Plan>(save: (plan: Plan) => Promise<boolean>) {
  const [saving, setSaving] = useState<Saving>("saved");
  const newest = useRef<Plan>(null);
  const isBusy = useRef(false);
  const isSettled = useRef(false);

  // The browser asks before the page is closed with a plan that isn't saved.
  useEffect(() => {
    if (saving === "saved") return;
    window.addEventListener("beforeunload", askBeforeLeaving);
    return () => window.removeEventListener("beforeunload", askBeforeLeaving);
  }, [saving]);

  /** One save at a time. Plans that are replaced while waiting are never sent. */
  async function savePlan(plan: Plan) {
    newest.current = plan;
    isSettled.current = false;
    setSaving("saving");
    if (isBusy.current) return;
    isBusy.current = true;
    let sent: Plan;
    let isSaved: boolean;
    do {
      sent = newest.current;
      isSaved = await save(sent);
    } while (newest.current !== sent);
    isBusy.current = false;
    setSaving(isSaved || isSettled.current ? "saved" : "failed");
  }

  /** The newest plan was saved in another way, so it no longer matters how its own save goes. */
  function isSavedAlready() {
    isSettled.current = true;
    if (!isBusy.current) setSaving("saved");
  }

  return { saving, savePlan, isSavedAlready };
}

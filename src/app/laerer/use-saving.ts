import { useEffect, useRef, useState } from "react";

export type Saving = "saved" | "saving" | "failed";

const PATIENCE = 10_000;

/** Saves the newest plan and tells how it went. `save` answers false, or fails, if it couldn't. */
export function useSaving<Plan>(save: (plan: Plan) => Promise<boolean>) {
  const [saving, setSaving] = useState<Saving>("saved");
  const newest = useRef<Plan>(null);

  // The browser asks before the page is closed with a plan that isn't saved.
  useEffect(() => {
    if (saving === "saved") return;
    const ask = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", ask);
    return () => window.removeEventListener("beforeunload", ask);
  }, [saving]);

  async function savePlan(plan: Plan) {
    newest.current = plan;
    setSaving("saving");
    const tooLate = new Promise<boolean>((resolve) => setTimeout(() => resolve(false), PATIENCE));
    const isSaved = await Promise.race([save(plan), tooLate]).catch(() => false);
    // A newer plan is on its way, and only that one matters now.
    if (newest.current === plan) setSaving(isSaved ? "saved" : "failed");
  }

  return { saving, savePlan };
}

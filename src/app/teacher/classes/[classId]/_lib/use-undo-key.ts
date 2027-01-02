import { useEffect, useEffectEvent } from "react";

/** Ctrl + Z, or ⌘Z, as everywhere else. Not while a box is open over the plan. */
export function useUndoKey(undo: () => void) {
  const onUndo = useEffectEvent(undo);
  useEffect(() => {
    function listen(event: KeyboardEvent) {
      const isUndo = (event.ctrlKey || event.metaKey) && !event.shiftKey && !event.altKey;
      if (!isUndo || event.key.toLowerCase() !== "z") return;
      if (document.querySelector("dialog[open]")) return;
      event.preventDefault();
      onUndo();
    }
    window.addEventListener("keydown", listen);
    return () => window.removeEventListener("keydown", listen);
  }, []);
}

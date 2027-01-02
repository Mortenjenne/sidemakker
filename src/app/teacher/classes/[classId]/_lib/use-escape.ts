import { useEffect, useEffectEvent } from "react";

/** Escape takes back a choice, while there is one. Not while a box is open: then it closes the box. */
export function useEscape(isOn: boolean, cancel: () => void) {
  const onEscape = useEffectEvent(cancel);
  useEffect(() => {
    if (!isOn) return;
    function listen({ key }: KeyboardEvent) {
      if (key === "Escape" && !document.querySelector("dialog[open]")) onEscape();
    }
    window.addEventListener("keydown", listen);
    return () => window.removeEventListener("keydown", listen);
  }, [isOn]);
}

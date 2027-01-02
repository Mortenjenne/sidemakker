import { useEffect, useEffectEvent } from "react";

/** Escape takes back a choice, while there is one. */
export function useEscape(isOn: boolean, cancel: () => void) {
  const onEscape = useEffectEvent(cancel);
  useEffect(() => {
    if (!isOn) return;
    const listen = ({ key }: KeyboardEvent) => void (key === "Escape" && onEscape());
    window.addEventListener("keydown", listen);
    return () => window.removeEventListener("keydown", listen);
  }, [isOn]);
}

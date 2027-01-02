import { useEffect, useEffectEvent } from "react";

/**
 * Escape, however it comes. In full screen the browser keeps the key for itself and leaves the full
 * screen, so that counts as well.
 */
export function useEscape(onEscape: () => void): void {
  const escaped = useEffectEvent(onEscape);
  useEffect(() => {
    const pressed = ({ key }: KeyboardEvent) => key === "Escape" && escaped();
    const changed = () => !document.fullscreenElement && escaped();
    addEventListener("keydown", pressed);
    document.addEventListener("fullscreenchange", changed);
    return () => {
      removeEventListener("keydown", pressed);
      document.removeEventListener("fullscreenchange", changed);
    };
  }, []);
}

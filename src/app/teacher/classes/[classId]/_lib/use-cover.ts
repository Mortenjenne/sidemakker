import { useEffect, useState } from "react";
import { flushSync } from "react-dom";

/**
 * The rules are covered until the teacher asks for them, because the class may be watching. That
 * hides them from those who look at the screen, not from someone who has the teacher's computer.
 */
export function useCover() {
  const [isShown, setShown] = useState(false);

  // The browser can keep the page and show it again as it was left, before anything here runs.
  useEffect(() => {
    const cover = () => flushSync(() => setShown(false));
    window.addEventListener("pagehide", cover);
    return () => window.removeEventListener("pagehide", cover);
  }, []);

  return { isShown, show: () => flushSync(() => setShown(true)) };
}

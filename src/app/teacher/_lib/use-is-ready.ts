import { useSyncExternalStore } from "react";

const never = () => () => {};

/**
 * False until the page listens. Before that, what is written would be lost: React empties the boxes
 * when it takes over, and the browser would send the form itself.
 */
export const useIsReady = () =>
  useSyncExternalStore(
    never,
    () => true,
    () => false,
  );

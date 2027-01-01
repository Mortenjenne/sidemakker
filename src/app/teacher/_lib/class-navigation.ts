import { createContext } from "react";

/** Lets the planner keep its class open while work still needs to save. */
export const BlockClassNavigation = createContext<(blocked: boolean) => void>(() => {});

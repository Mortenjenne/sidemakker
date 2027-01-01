import { TEACHER } from "./addresses";

/** Where the next page finds the name of the class that was deleted. Only this window can read it. */
const DELETED = "deleted-class";
let isDeleted = false;

/** The browser asks before the page is closed, unless its class is gone and nothing can be saved. */
export function askBeforeLeaving(event: BeforeUnloadEvent) {
  if (!isDeleted) event.preventDefault();
}

/** Opens another class in place of the one that is gone, so Back doesn't lead to this page again. */
export function leaveDeleted(name: string) {
  isDeleted = true;
  sessionStorage.setItem(DELETED, name);
  location.replace(TEACHER);
}

/** The class that was deleted just before this page opened. It is told once, and then forgotten. */
export function takeDeleted(): string | null {
  const name = sessionStorage.getItem(DELETED);
  sessionStorage.removeItem(DELETED);
  return name;
}

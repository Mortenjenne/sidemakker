/** The teacher's start page. It sends them on to the class they had open last. */
export const TEACHER = "/teacher";
/** Where a new class is made. */
export const NEW_CLASS = `${TEACHER}/classes/new`;
export const SAVE_PLAN = `${TEACHER}/api/save-plan`;
export const PUBLISH_PLAN = `${TEACHER}/api/publish-plan`;
export const REPLACE_CODE = `${TEACHER}/api/replace-code`;
export const CREATE_CLASS = `${TEACHER}/api/create-class`;
export const DELETE_CLASS = `${TEACHER}/api/delete-class`;
export const ADD_STUDENT = `${TEACHER}/api/add-student`;
export const RENAME_STUDENT = `${TEACHER}/api/rename-student`;
export const REMOVE_STUDENT = `${TEACHER}/api/remove-student`;
export const RESTORE_STUDENT = `${TEACHER}/api/restore-student`;

export const ADD_RULE = `${TEACHER}/api/add-rule`;
export const REMOVE_RULE = `${TEACHER}/api/remove-rule`;

export const MOVE_TABLE = `${TEACHER}/api/move-table`;
export const EDIT_TABLES = `${TEACHER}/api/edit-tables`;

/** A picture from the show, for the teacher to choose it by. */
export const SHOW_PICTURE = `${TEACHER}/posters/parachute.jpg`;
/** Where the show gets its plan. */
export const LOAD_SHOW = `${TEACHER}/api/load-show`;

export const LOGIN = `${TEACHER}/login`;
export const CHECK_PASSWORD = `${LOGIN}/check`;
export const CHECK_CODE = `${LOGIN}/code`;
/** The header with what the door tells the login page. Anyone can send one, so it is only text. */
export const FROM_THE_DOOR = "x-from-the-door";
export const LOGOUT = `${TEACHER}/logout`;

/** The names of the cookies that remember how the teacher left the page. */
export const LAST_CLASS = "last-class";
export const SIDEBAR = "class-sidebar";

/** The number of a class in an address. Longer ones than this don't fit in the database. */
export const isClassNumber = (text: unknown): text is string =>
  typeof text === "string" && /^\d{1,9}$/.test(text);

export type Tab = "plan" | "students" | "rules" | "shows";

export const classAddress = (id: number, tab: Tab = "plan") =>
  `${TEACHER}/classes/${id}${tab === "plan" ? "" : `/${tab}`}`;

/** What the class watches on the big screen. It opens in a tab of the browser's own. */
export const showAddress = (id: number) => `${classAddress(id)}/show`;

/** True for the pages that a login may lead on to. Anything else could be another website. */
export const isTeacherPage = (address: unknown): address is string =>
  typeof address === "string" &&
  /^\/teacher(\/classes\/(new|\d{1,9}(\/(students|rules|shows?))?))?$/.test(address);

/**
 * Where a page is now that had its address in Danish until 2027-01-01. The server's own check and
 * `scripts/measure.mjs` still ask for the old one, which also works for the version before.
 */
export const OLD_TEACHER = "/laerer";
export function newAddressFor(search: URLSearchParams): string {
  const id = search.get("klasse");
  if (!isClassNumber(id)) return TEACHER;
  return classAddress(Number(id), search.get("fane") === "elever" ? "students" : "plan");
}

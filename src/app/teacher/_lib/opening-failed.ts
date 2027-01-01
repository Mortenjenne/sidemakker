import { logFailure } from "../../../server/log";

/** Shows the page for errors, without writing what the database said about it. */
export function openingFailed(error: unknown): never {
  logFailure("Opening a class", error);
  throw new Error("The class could not be opened");
}

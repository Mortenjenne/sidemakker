import type { Pair, Rules } from "../seating/pairs";

/** A student's name is also what tells students apart: "Emma K" and "Emma S". */
export type SchoolClass = { students: string[]; rules: Rules };

const students = [
  ["Alma", "Amina", "Anne-Sophie", "Bo", "Christoffer", "Clara", "Emil", "Emma K"],
  ["Emma S", "Freja", "Ida", "Laura", "Maja", "Mohammed", "Noah", "Oskar"],
  ["Sebastian", "Valdemar", "Wilhelmina", "Yusuf", "Zoe", "Ægir", "Øyvind", "Åse"],
].flat();

const rules: Rules = {
  apart: [
    ["Noah", "Oskar"],
    ["Noah", "Emil"],
    ["Emma K", "Emma S"],
  ],
  together: [["Yusuf", "Åse"]],
};

const everyonePairedWith = (one: string): Pair[] =>
  students.filter((other) => other !== one).map((other) => [one, other]);

/** Made-up classes that show what can happen, until a class can be saved and changed. */
const classes: Record<string, SchoolClass> = {
  ulige: { students: students.slice(0, -1), rules: { apart: rules.apart, together: [] } },
  "for-mange": { students: [...students, "Liv", "Otto", "Sofus"], rules },
  umulig: { students, rules: { apart: everyonePairedWith("Noah"), together: [] } },
};

export function findExampleClass(name: unknown): SchoolClass {
  const chosen = typeof name === "string" && Object.hasOwn(classes, name) ? classes[name] : null;
  return chosen ?? { students, rules };
}

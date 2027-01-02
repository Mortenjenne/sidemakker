import * as v from "valibot";
import type { RuleInClass } from "../../../../server/rules";
import { Id, Whole } from "./fields";
import { readJson } from "./read-json";

const Asked = v.object({
  classId: Whole,
  kind: v.picklist(["apart", "together"]),
  pair: v.strictTuple([Id, Id]),
});

/** A rule to add or remove, or null if it isn't one. */
export const readRule = (request: Request): Promise<RuleInClass | null> => readJson(request, Asked);

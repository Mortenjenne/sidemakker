import * as v from "valibot";
import { isClassCode } from "../../../../server/class-code";
import { Whole } from "./fields";
import { readJson } from "./read-json";

const Code = v.object({ classId: Whole, code: v.pipe(v.string(), v.check(isClassCode)) });

/** A class and the code that it should no longer have. Null if it can't be a code. */
export const readCode = (request: Request) => readJson(request, Code);

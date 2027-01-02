import * as v from "valibot";
import type { TableMove } from "../../../../server/room";
import { Whole } from "./fields";
import { readJson } from "./read-json";

/** Half a centimetre at the finest. No room is a hundred metres long. */
const Centimetres = v.pipe(v.number(), v.minValue(0), v.maxValue(10_000), v.multipleOf(0.5));

const Move = v.object({
  classId: Whole,
  table: Whole,
  to: v.object({ x: Centimetres, y: Centimetres }),
});

/** A table and its new spot, or null if it can't be one. Whether the spot is free is not known here. */
export const readTableMove = (request: Request): Promise<TableMove | null> =>
  readJson(request, Move);

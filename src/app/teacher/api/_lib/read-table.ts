import * as v from "valibot";
import { ANGLES } from "../../../../room/room";
import type { TableMove } from "../../../../server/room";
import { Whole } from "./fields";
import { readJson } from "./read-json";

/** Half a centimetre at the finest. No room is a hundred metres long. */
const Centimetres = v.pipe(v.number(), v.minValue(0), v.maxValue(10_000), v.multipleOf(0.5));

/** In degrees clockwise. Left out for a table that is only moved, and then it keeps the one it has. */
const Angle = v.picklist(ANGLES);

const Move = v.object({
  classId: Whole,
  table: Whole,
  to: v.object({ x: Centimetres, y: Centimetres, angle: v.exactOptional(Angle) }),
});

/** A table and its new spot and angle, or null if it can't be one. Whether the spot is free is not known here. */
export const readTableMove = (request: Request): Promise<TableMove | null> =>
  readJson(request, Move);

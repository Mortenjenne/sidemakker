import { useRef } from "react";
import { toast } from "sonner";
import { isSameSpot, standsTheSame, tablesBeside } from "../../../../../room/moving";
import { tableNumber, type Room, type Spot, type Standing } from "../../../../../room/room";
import { turnSpot } from "../../../../../room/turning";
import { teacherTexts } from "../../../../../texts/teacher";
import type { Tables } from "./use-tables";

const texts = teacherTexts.tables;

/** Where a table stood before its first turn, and every way it has stood since. */
type Turning = { table: number; from: Spot; stood: Standing[] };

/** "Drej". Every turn starts from where the table stood before the first one, until it is moved. */
export function useTurning(room: Room, tables: Tables, tell: (text: string) => void) {
  const turning = useRef<Turning | null>(null);

  function turn(table: number) {
    const stands = tables.now()[table - 1]!;
    const number = tableNumber(stands, table);
    const goingOn =
      turning.current?.table === table &&
      turning.current.stood.some((way) => standsTheSame(way, stands))
        ? turning.current
        : { table, from: stands, stood: [stands] };
    turning.current = goingOn;
    const to = turnSpot(tables.now(), table, goingOn.from, room);
    if (!to || !tables.move(table, to)) {
      toast.error(texts.noSpaceToTurn(number), { id: "tables" });
      return;
    }
    goingOn.stood.push(to);
    const beside = tablesBeside(tables.now(), table, to).map((position) =>
      tableNumber(tables.now()[position - 1]!, position),
    );
    tell(texts.turned(number, !isSameSpot(to, goingOn.from), beside));
  }

  return { turn, forgetTurns: () => void (turning.current = null) };
}

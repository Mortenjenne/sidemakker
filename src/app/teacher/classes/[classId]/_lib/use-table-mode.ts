import { useRef, useState, type KeyboardEvent, type RefObject } from "react";
import { flushSync } from "react-dom";
import { type Direction, isSameSpot, stepSpot, tablesBeside } from "../../../../../room/moving";
import { tableNumber, type Room, type Spot } from "../../../../../room/room";
import { teacherTexts } from "../../../../../texts/teacher";
import { glideTables } from "./glide";
import { arrowIn } from "./steer";
import { useEscape } from "./use-escape";
import { useTableDrag } from "./use-table-drag";
import type { Tables } from "./use-tables";
import { useTurning } from "./use-turning";

const texts = teacherTexts.tables;

const KEYS = {
  ArrowLeft: "left",
  ArrowRight: "right",
  ArrowUp: "up",
  ArrowDown: "down",
} as const;

export type TableMode = ReturnType<typeof useTableMode>;

/** "Ret bordene": the tables are moved and turned here, and nothing else. Dragged, or chosen and then steered. */
export function useTableMode(
  area: RefObject<HTMLElement | null>,
  room: Room,
  standing: Tables,
  tell: (text: string) => void,
) {
  const [isOn, setOn] = useState(false);
  const choosing = useChosenTable(room, standing, tell);
  const { setChosen, press } = choosing;
  const opener = useRef<HTMLButtonElement>(null);
  const closer = useRef<HTMLButtonElement>(null);
  const { lifted, stopDrag } = useTableDrag(area, room, {
    now: standing.now,
    onDrop: drop,
    onTap: press,
  });

  function drop(table: number, to: Spot | null, putDown: () => void) {
    const stands = standing.now()[table - 1];
    if (
      !stands ||
      to === null ||
      isSameSpot(to, stands) ||
      !standing.move(table, to, { also: putDown })
    )
      return glideTables(putDown);
    // So the arrows can take it the last bit.
    setChosen(table);
    const beside = tablesBeside(standing.now(), table, to);
    tell(texts.moved(tableNumber(stands, table), numbersOf(standing, beside)));
  }

  /** The button that was pressed is gone afterwards, and the keyboard needs somewhere to be. */
  function switchTo(on: boolean) {
    stopDrag();
    flushSync(() => {
      setOn(on);
      setChosen(null);
    });
    (on ? closer : opener).current?.focus({ preventScroll: true });
  }

  return {
    isOn,
    lifted,
    opener,
    closer,
    ...choosing,
    stopDrag,
    open: () => switchTo(true),
    close: () => switchTo(false),
  };
}

/** The table that the arrows move and "Drej" turns. Nothing is chosen outside the mode. */
function useChosenTable(room: Room, standing: Tables, tell: (text: string) => void) {
  const [chosen, setChosen] = useState<number | null>(null);
  const isStuck = useRef(false);
  const { turn, forgetTurns } = useTurning(room, standing, tell);

  function choose(table: number | null) {
    forgetTurns();
    setChosen(table);
  }

  function press(table: number) {
    if (table === chosen) return cancel();
    choose(table);
    tell(texts.chosen(numbersOf(standing, [table])[0]!));
  }

  function cancel() {
    choose(null);
    tell(texts.cancelled);
  }
  useEscape(chosen !== null, cancel);

  /** False if the table can't go any further. */
  function step(direction: Direction, isMore: boolean): boolean {
    if (chosen === null) return false;
    const to = stepSpot(standing.now(), chosen, direction, room);
    const isMoved = to !== null && standing.move(chosen, to, { isMore });
    // Once is enough while an arrow is held down.
    if (!isMore || (!isMoved && !isStuck.current)) {
      const [number] = numbersOf(standing, [chosen]);
      tell(
        isMoved
          ? texts.moved(number!, numbersOf(standing, tablesBeside(standing.now(), chosen, to)))
          : texts.blocked(number!),
      );
    }
    isStuck.current = !isMoved;
    return isMoved;
  }

  /** True if the key moved the chosen table. Otherwise the arrows go between the tables. */
  function onKey(event: KeyboardEvent<HTMLElement>): boolean {
    const arrow = arrowIn(event);
    if (chosen === null || !arrow) return false;
    event.preventDefault();
    step(KEYS[arrow], event.repeat);
    return true;
  }

  return {
    chosen,
    setChosen,
    choose,
    press,
    step,
    turn: () => chosen !== null && turn(chosen),
    onKey,
  };
}

const numbersOf = (standing: Tables, positions: number[]) =>
  positions.map((position) => tableNumber(standing.now()[position - 1]!, position));

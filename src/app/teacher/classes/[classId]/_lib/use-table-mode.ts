import { useRef, useState, type KeyboardEvent, type RefObject } from "react";
import { flushSync } from "react-dom";
import { type Direction, stepSpot } from "../../../../../room/moving";
import type { Room, Spot } from "../../../../../room/room";
import { teacherTexts } from "../../../../../texts/teacher";
import { glideTables } from "./glide";
import { useEscape } from "./use-escape";
import { useTableDrag } from "./use-table-drag";
import type { Tables } from "./use-tables";

const texts = teacherTexts.tables;

const KEYS: Record<string, Direction> = {
  ArrowLeft: "left",
  ArrowRight: "right",
  ArrowUp: "up",
  ArrowDown: "down",
};

export type TableMode = ReturnType<typeof useTableMode>;

/** "Ret bordene": the tables are moved here, and nothing else. Dragged, or chosen and then steered. */
export function useTableMode(
  area: RefObject<HTMLElement | null>,
  room: Room,
  standing: Tables,
  tell: (text: string) => void,
) {
  const [isOn, setOn] = useState(false);
  const choosing = useChosenTable(room, standing, tell);
  const { chosen, setChosen, press } = choosing;
  const opener = useRef<HTMLButtonElement>(null);
  const closer = useRef<HTMLButtonElement>(null);
  const { lifted, stopDrag } = useTableDrag(area, room, {
    now: standing.now,
    onDrop: drop,
    onTap: press,
  });

  function drop(table: number, to: Spot | null, putDown: () => void) {
    const stands = standing.now()[table - 1]!;
    const isBack = to === null || (to.x === stands.x && to.y === stands.y);
    if (isBack || !standing.move(table, to, { also: putDown })) return glideTables(putDown);
    // So the arrows can take it the last bit.
    setChosen(table);
    tell(texts.moved(table));
  }

  /** The button that was pressed is gone afterwards, and the keyboard needs somewhere to be. */
  function turn(on: boolean) {
    stopDrag();
    flushSync(() => {
      setOn(on);
      setChosen(null);
    });
    (on ? closer : opener).current?.focus({ preventScroll: true });
  }

  const ways = { stopDrag, open: () => turn(true), close: () => turn(false) };
  return {
    isOn,
    chosen,
    lifted,
    opener,
    closer,
    press,
    ...ways,
    step: choosing.step,
    onKey: choosing.onKey,
  };
}

/** The table that the arrows move. Nothing is chosen outside the mode. */
function useChosenTable(room: Room, standing: Tables, tell: (text: string) => void) {
  const [chosen, setChosen] = useState<number | null>(null);

  function press(table: number) {
    if (table === chosen) return cancel();
    setChosen(table);
    tell(texts.chosen(table));
  }

  function cancel() {
    setChosen(null);
    tell(texts.cancelled);
  }
  useEscape(chosen !== null, cancel);

  /** False if the table can't go any further. */
  function step(direction: Direction, isMore: boolean): boolean {
    if (chosen === null) return false;
    const to = stepSpot(standing.now(), chosen, direction, room);
    const isMoved = to !== null && standing.move(chosen, to, { isMore });
    if (!isMoved || !isMore) tell(isMoved ? texts.moved(chosen) : texts.blocked(chosen));
    return isMoved;
  }

  /** True if the key moved the chosen table. Otherwise the arrows go between the tables. */
  function onKey(event: KeyboardEvent<HTMLElement>): boolean {
    const direction = KEYS[event.key];
    const isAlone = !(event.altKey || event.ctrlKey || event.metaKey || event.shiftKey);
    if (chosen === null || !direction || !isAlone) return false;
    event.preventDefault();
    step(direction, event.repeat);
    return true;
  }

  return { chosen, setChosen, press, step, onKey };
}

import { useEffect, useEffectEvent, useRef, useState } from "react";
import type { Room } from "../../../../../../room/room";
import type { ShowPlan } from "../../../../../../server/show";
import type { Film, PlaceOnScreen } from "../../../../../../shows/parachute/film";
import type { Words } from "../../../../../../shows/parachute/words";
import { fetchFilm } from "./fetch-film";

const SILENCE: Words = { inAir: 0, landed: [], table: null };
const isSame = (one: Words, other: Words) =>
  one.inAir === other.inAir &&
  one.table === other.table &&
  one.landed.length === other.landed.length;

/** Two pictures later, so what was just changed on the page can be seen before the heavy work. */
const nextPicture = () =>
  new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));

/** Where the walls of the drawing are, as parts of the whole screen. */
function placeOf(drawing: HTMLElement | null, screen: HTMLElement): PlaceOnScreen | undefined {
  const walls = drawing?.querySelector<HTMLElement>(".walls");
  if (!walls) return undefined;
  const [inner, outer] = [walls.getBoundingClientRect(), screen.getBoundingClientRect()];
  return {
    x: (inner.left + inner.width / 2 - outer.left) / outer.width,
    y: (inner.top + inner.height / 2 - outer.top) / outer.height,
    width: walls.clientWidth / outer.width,
  };
}

/** A film without a class, that is ready to get one. */
type Empty = { film: Film; room: Room };

/** The film on the page: where it is drawn, and what is written on it. `room` is null without a plan. */
export function useFilm(room: Room | null) {
  const screen = useRef<HTMLDivElement>(null);
  const drawing = useRef<HTMLDivElement>(null);
  const film = useRef<Film | null>(null);
  const empty = useRef<Promise<Empty> | null>(null);
  const [words, setWords] = useState(SILENCE);

  async function openEmpty(inRoom: Room): Promise<Empty> {
    const { openFilm, nobodyIn, files } = await fetchFilm();
    await nextPicture();
    const place = screen.current;
    if (!place) throw new Error("The page was left.");
    film.current = openFilm(files, nobodyIn(inRoom), {
      place,
      drawing: () => placeOf(drawing.current, place),
      onWords: (now) => setWords((before) => (isSame(before, now) ? before : now)),
    });
    await film.current.getReady();
    return { film: film.current, room: inRoom };
  }

  function close() {
    film.current?.stop();
    film.current = null;
    empty.current = null;
  }

  /** The city takes seconds to get ready, and it is the same whoever sits where. */
  function prepare(inRoom: Room): Promise<Empty> {
    const mine = (empty.current ??= openEmpty(inRoom));
    mine.catch(() => empty.current === mine && close());
    return mine;
  }

  const begin = useEffectEvent(() => room && prepare(room).catch(() => {}));
  const end = useEffectEvent(close);
  useEffect(() => {
    // While the class sits down, so nobody has to wait for it afterwards.
    void begin();
    return () => end();
  }, []);

  /** True when it can be played, and false if it was given up on the way. */
  async function open(plan: ShowPlan, isStillWanted: () => boolean): Promise<boolean> {
    let ready = await prepare(plan.room);
    if (!isStillWanted()) return false;
    if (ready.room.width !== plan.room.width || ready.room.depth !== plan.room.depth) {
      close();
      ready = await prepare(plan.room);
      if (!isStillWanted()) return false;
    }
    ready.film.seat(plan);
    return (await ready.film.getReady({ moments: 8 })) === "ended" && isStillWanted();
  }

  /** Resolves when the city is ready. */
  const cityIsReady = async () => void (room && (await prepare(room)));

  return { screen, drawing, film, words, cityIsReady, open, close };
}

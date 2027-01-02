import { useEffect, useRef, useState } from "react";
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

/** The film on the page: where it is drawn, and what is written on it. */
export function useFilm(isNeeded: boolean) {
  const screen = useRef<HTMLDivElement>(null);
  const drawing = useRef<HTMLDivElement>(null);
  const film = useRef<Film | null>(null);
  const [words, setWords] = useState(SILENCE);

  useEffect(() => {
    // While the class sits down, so nobody has to wait for it afterwards.
    if (isNeeded) fetchFilm().catch(() => {});
    return () => film.current?.stop();
  }, [isNeeded]);

  /** True when it can be played, and false if it was given up on the way. */
  async function open(plan: ShowPlan, isStillWanted: () => boolean): Promise<boolean> {
    const { openFilm, files } = await fetchFilm();
    await nextPicture();
    if (!isStillWanted()) return false;
    const place = screen.current!;
    const opened = openFilm(files, plan, {
      place,
      drawing: () => placeOf(drawing.current, place),
      onWords: (now) => setWords((before) => (isSame(before, now) ? before : now)),
    });
    film.current = opened;
    return (await opened.getReady()) === "ended" && isStillWanted();
  }

  function close() {
    film.current?.stop();
    film.current = null;
  }

  return { screen, drawing, film, words, open, close };
}

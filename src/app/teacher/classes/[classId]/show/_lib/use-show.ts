import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import type { Show, ShowPlan } from "../../../../../../server/show";
import { askServer } from "../../../../_lib/ask-server";
import { fillScreen, leaveFullScreen } from "./full-screen";
import { useEscape } from "./use-escape";
import { useFilm } from "./use-film";

/** "no answer" is the start picture with a message, and "failed" is a computer that can't draw it. */
export type Stage =
  "start" | "preparing" | "playing" | "finished" | "not ready" | "no answer" | "failed";

type Asked = { classId: number; loadFrom: string; isReady: boolean };

/** The show from the start picture to the finished plan. It is always in exactly one stage. */
export function useShow({ classId, loadFrom, isReady }: Asked) {
  const [stage, setStage] = useState<Stage>(isReady ? "start" : "not ready");
  const [plan, setPlan] = useState<ShowPlan | null>(null);
  const { film, open, close, ...onScreen } = useFilm(isReady);
  /** Counted up when something is started or given up, so an answer that comes too late is ignored. */
  const turn = useRef(0);

  function stopWith(next: Stage) {
    turn.current++;
    close();
    setStage(next);
    leaveFullScreen();
  }

  async function play(mine: number) {
    setStage("playing");
    const how = await film.current?.play();
    if (how !== "stopped" && mine === turn.current) setStage("finished");
  }

  async function prepare(mine: number) {
    const show = await askServer<Show>(loadFrom, { classId });
    if (mine !== turn.current) return;
    if (show === "no answer") return stopWith("no answer");
    if (!show?.plan) return stopWith("not ready");
    // The film asks where the drawing is, so it has to be there first.
    flushSync(() => setPlan(show.plan));
    if (await open(show.plan, () => mine === turn.current)) await play(mine);
  }

  /** Does the work, and tells if this computer can't do it. */
  function attempt(work: (mine: number) => Promise<void>) {
    const mine = ++turn.current;
    // At once, because the browser only allows it right after a press.
    fillScreen();
    work(mine).catch((error: unknown) => {
      console.error(error);
      if (mine === turn.current) stopWith("failed");
    });
  }

  function start() {
    setStage("preparing");
    attempt(prepare);
  }

  useEscape(() => {
    if (stage === "playing") film.current?.skip();
    // Nothing has been shown yet, and it stays that way.
    if (stage === "preparing") stopWith("start");
  });

  return {
    ...onScreen,
    stage,
    plan,
    start,
    // Without a film there was only the plan to see, so it is tried once more.
    again: () => (film.current ? attempt(play) : start()),
    skip: () => film.current?.skip(),
    showSeats: () => setStage("finished"),
  };
}

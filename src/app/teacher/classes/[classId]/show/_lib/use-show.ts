import { useState } from "react";
import { flushSync } from "react-dom";
import type { Room } from "../../../../../../room/room";
import type { Show, ShowPlan } from "../../../../../../server/show";
import { askServer } from "../../../../_lib/ask-server";
import { leaveFullScreen } from "./full-screen";
import { useEscape } from "./use-escape";
import { useFilm } from "./use-film";
import { useTurns } from "./use-turns";

/** "no answer" is the start picture with a message, and "failed" is a computer that can't draw it. */
export type Stage =
  "start" | "preparing" | "playing" | "finished" | "not ready" | "no answer" | "failed";

type Asked = { classId: number; loadFrom: string; room: Room | null };

/** The show from the start picture to the finished plan. It is always in exactly one stage. */
export function useShow({ classId, loadFrom, room }: Asked) {
  const [stage, setStage] = useState<Stage>(room ? "start" : "not ready");
  const [plan, setPlan] = useState<ShowPlan | null>(null);
  const { film, cityIsReady, open, close, ...onScreen } = useFilm(room);
  const { attempt, giveUp } = useTurns(() => {
    close();
    stopWith("failed");
  });

  function stopWith(next: Stage) {
    giveUp();
    setStage(next);
    void leaveFullScreen();
  }

  async function play(isMyTurn: () => boolean) {
    setStage("playing");
    const how = await film.current?.play();
    if (how !== "stopped" && isMyTurn()) setStage("finished");
  }

  async function prepare(isMyTurn: () => boolean) {
    // First this, or a slow computer could be too busy to hear the answer in time. If it fails, it can be
    // because the login has ended, which the answer tells. Otherwise `open` tries again.
    await cityIsReady().catch(() => {});
    const show = await askServer<Show>(loadFrom, { classId });
    if (!isMyTurn()) return;
    if (show === "no answer") return stopWith("no answer");
    // The login has ended, or the class is gone. The page itself knows which, and leads back here.
    if (show === null) return location.reload();
    if (!show.plan) return stopWith("not ready");
    // The film asks where the drawing is, so it has to be there first.
    flushSync(() => setPlan(show.plan));
    if (await open(show.plan, isMyTurn)) await play(isMyTurn);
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
    /** Back to the start picture, where there are no seats. */
    leave() {
      stopWith("start");
      setPlan(null);
    },
  };
}

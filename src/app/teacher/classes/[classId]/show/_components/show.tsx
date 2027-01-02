"use client";

import type { Room } from "../../../../../../room/room";
import { showTexts } from "../../../../../../texts/show";
import { useShow } from "../_lib/use-show";
import { FinishedPlan } from "./finished-plan";
import styles from "./show.module.css";
import { StartPicture } from "./start-picture";
import { WhilePlaying } from "./while-playing";

type Props = {
  classId: number;
  /** The name of the class. */
  name: string;
  /** Null when the plan can't be played. */
  room: Room | null;
  /** The address that the plan is asked for at, and the one where the teacher can change it. */
  loadFrom: string;
  planner: string;
};

/** One screen from the start picture to the finished plan. */
export function Show({ classId, name, room, loadFrom, planner }: Props) {
  const show = useShow({ classId, loadFrom, room });
  const { stage, plan } = show;
  return (
    <main className={styles.show} data-stage={stage}>
      <div ref={show.screen} className={styles.screen} aria-hidden />
      {plan && (
        <FinishedPlan
          ref={show.drawing}
          name={name}
          plan={plan}
          isShown={stage === "finished"}
          onAgain={show.again}
          onClose={() => {
            // A tab that was opened by hand, as from a bookmark, can't be closed. Then this is what the
            // class sees, and not the planner with its locks.
            show.leave();
            window.close();
          }}
        />
      )}
      {stage === "playing" && <WhilePlaying words={show.words} onSkip={show.skip} />}
      {/* Not a link while it plays, or a tap there would lead away from the film. */}
      {stage === "playing" && <p className={styles.map}>{showTexts.map}</p>}
      {stage === "finished" && (
        <a
          className={styles.map}
          href="https://www.openstreetmap.org/copyright"
          target="_blank"
          rel="noreferrer"
        >
          {showTexts.map}
        </a>
      )}
      <StartPicture
        name={name}
        stage={stage}
        planner={planner}
        onStart={show.start}
        onShowSeats={show.showSeats}
      />
    </main>
  );
}

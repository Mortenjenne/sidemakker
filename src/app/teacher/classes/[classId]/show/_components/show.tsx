"use client";

import { showTexts } from "../../../../../../texts/show";
import { leaveFullScreen } from "../_lib/full-screen";
import { useShow } from "../_lib/use-show";
import { FinishedPlan } from "./finished-plan";
import styles from "./show.module.css";
import { StartPicture } from "./start-picture";
import { WhilePlaying } from "./while-playing";

type Props = {
  classId: number;
  /** The name of the class. */
  name: string;
  isReady: boolean;
  /** The address that the plan is asked for at, and the one where the teacher can change it. */
  loadFrom: string;
  planner: string;
};

/** Closes the tab. One that the browser won't let us close goes back to the planner instead. */
function closeTab(planner: string) {
  leaveFullScreen();
  window.close();
  setTimeout(() => location.assign(planner), 200);
}

/** One screen from the start picture to the finished plan. */
export function Show({ classId, name, isReady, loadFrom, planner }: Props) {
  const show = useShow({ classId, loadFrom, isReady });
  const { stage, plan } = show;
  const hasFilm = stage === "playing" || stage === "finished";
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
          onClose={() => closeTab(planner)}
        />
      )}
      {stage === "playing" && <WhilePlaying words={show.words} onSkip={show.skip} />}
      {hasFilm && (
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

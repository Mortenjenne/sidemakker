import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import type { NewPlan, PlannerData, Seats } from "../../server/planner";
import { teacherTexts } from "../../texts/teacher";
import { askServer } from "./ask-server";

type Props = {
  seats: Seats;
  /** The plan as it is sent. */
  inOrder: (seats: Seats) => NewPlan;
  /** What the students could see when the page was opened. */
  published: PlannerData["published"];
  /** True if the plan has changed since the page was opened. */
  hasChanged: boolean;
  /** Publishing saves the plan as well. */
  onPublished: (seats: Seats) => void;
};

/** How it went the last time, and with which plan. It says nothing about a newer one. */
type Attempt = { seats: Seats; went: "on its way" | "well" | "refused" | "unknown" };

/** Tells what the students can see, and lets the teacher show them the plan on the screen. */
export function Publishing({ seats, inOrder, published, hasChanged, onPublished }: Props) {
  const [code, setCode] = useState(published?.code ?? null);
  const [attempt, setAttempt] = useState<Attempt | null>(null);
  const button = useRef<HTMLButtonElement>(null);
  const link = useRef<HTMLAnchorElement>(null);

  const wasNewest = !hasChanged && (published?.isNewest ?? false);
  const went = attempt?.seats === seats ? attempt.went : wasNewest ? "well" : "not tried";
  const isWaiting = attempt?.went === "on its way";

  async function publish() {
    if (isWaiting) return;
    setAttempt({ seats, went: "on its way" });
    const answer = await askServer<string>("/laerer/udgiv", inOrder(seats));
    // Without an answer it may have worked all the same, so don't say that it didn't.
    if (answer === "no answer") return setAttempt({ seats, went: "unknown" });
    if (answer === null) return setAttempt({ seats, went: "refused" });
    const hadFocus = document.activeElement === button.current;
    flushSync(() => {
      setCode(answer);
      setAttempt({ seats, went: "well" });
    });
    onPublished(seats);
    // The button is gone now, and the keyboard needs somewhere to be.
    if (hadFocus) link.current?.focus();
  }

  return (
    <section className="publishing" aria-label={teacherTexts.publish}>
      <div className={code ? "for-students has-code" : "for-students"}>
        <div role="status">
          <p className={went}>{whatStudentsSee(went, code !== null)}</p>
          {code && <strong>{`${code.slice(0, 4)} ${code.slice(4)}`}</strong>}
        </div>
        {went === "well" ? (
          <a ref={link} href={`/plan/${code}`} target="_blank" rel="noreferrer">
            {teacherTexts.open}
          </a>
        ) : (
          <button ref={button} className="press small" aria-disabled={isWaiting} onClick={publish}>
            {isWaiting ? teacherTexts.publishing : whatToPress(code !== null)}
          </button>
        )}
      </div>
    </section>
  );
}

function whatStudentsSee(went: Attempt["went"] | "not tried", hasCode: boolean): string {
  if (went === "well") return teacherTexts.visible;
  if (went === "refused") return teacherTexts.notPublished;
  if (went === "unknown") return teacherTexts.maybePublished;
  return hasCode ? teacherTexts.outdated : teacherTexts.hidden;
}

const whatToPress = (hasCode: boolean) =>
  hasCode ? teacherTexts.publishAgain : teacherTexts.publish;

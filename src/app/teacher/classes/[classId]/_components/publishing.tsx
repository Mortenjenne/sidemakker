import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { toast } from "sonner";
import type { PlannerData, Seats } from "../../../../../server/planner";
import { teacherTexts } from "../../../../../texts/teacher";
import { spacedCode } from "../_lib/spaced-code";
import styles from "./publishing.module.css";
import { Sharing } from "./sharing";

type Props = {
  classId: number;
  address: string | null;
  /** False while someone waits for a seat. What was published can still be shared. */
  canPublish: boolean;
  seats: Seats;
  publishPlan: (seats: Seats) => Promise<string | null>;
  /** What the students could see when the page was opened. */
  published: PlannerData["published"];
  /** True if the plan has changed since the page was opened. */
  hasChanged: boolean;
  /** Publishing saves the plan as well. */
  onPublished: (seats: Seats) => void;
};

/** How it went the last time, and with which plan. It says nothing about a newer one. */
type Attempt = { seats: Seats; went: "on its way" | "well" | "refused" | "unknown" };
type Went = Attempt["went"] | "not tried";

function usePublication({ seats, publishPlan, published, hasChanged, onPublished }: Props) {
  const [code, setCode] = useState(published?.code ?? null);
  const [timesPublished, setTimesPublished] = useState(0);
  const [attempt, setAttempt] = useState<Attempt | null>(null);
  const button = useRef<HTMLButtonElement>(null);
  const link = useRef<HTMLAnchorElement>(null);

  const wasNewest = !hasChanged && (published?.isNewest ?? false);
  const went: Went = attempt?.seats === seats ? attempt.went : wasNewest ? "well" : "not tried";
  const isWaiting = attempt?.went === "on its way";

  async function publish() {
    if (isWaiting) return;
    setAttempt({ seats, went: "on its way" });
    const answer = await publishPlan(seats);
    // Without an answer it may have worked all the same, so don't say that it didn't.
    if (answer === "no answer") {
      setAttempt({ seats, went: "unknown" });
      toast.error(teacherTexts.publishNoReply, { id: "publication" });
      return;
    }
    if (answer === null) {
      setAttempt({ seats, went: "refused" });
      toast.error(teacherTexts.publishRefused, { id: "publication" });
      return;
    }
    const hadFocus = document.activeElement === button.current;
    flushSync(() => {
      setCode(answer);
      setTimesPublished((times) => times + 1);
      setAttempt({ seats, went: "well" });
    });
    onPublished(seats);
    toast.success(teacherTexts.publishSuccess, { id: "publication" });
    // The button is gone now, and the keyboard needs somewhere to be.
    if (hadFocus) link.current?.focus();
  }

  return { code, setCode, timesPublished, went, isWaiting, publish, button, link };
}

/** Tells what the students can see, and lets the teacher show them the plan on the screen. */
export function Publishing(props: Props) {
  const { code, went, isWaiting, ...publication } = usePublication(props);
  if (!props.canPublish && code === null) return null;
  return (
    <section className={styles.publication} aria-label={teacherTexts.publish}>
      {/* "has-code" has no style of its own. The browser tests find the code by it. */}
      <div className={code ? `has-code ${styles.students} ${styles.code}` : styles.students}>
        <div role="status">
          <h2>{went === "well" ? teacherTexts.published : teacherTexts.draft}</h2>
          <p className={isWrong(went) ? styles.wrong : undefined}>
            {whatStudentsSee(went, code !== null)}
          </p>
          {code && <strong>{spacedCode(code)}</strong>}
        </div>
        {went === "well" ? (
          <a
            ref={publication.link}
            className="press workspace-action"
            href={`/plan/${code}`}
            target="_blank"
            rel="noreferrer"
          >
            {teacherTexts.open}
          </a>
        ) : (
          props.canPublish && (
            <button
              ref={publication.button}
              className="press workspace-action"
              aria-disabled={isWaiting}
              onClick={publication.publish}
            >
              {isWaiting ? teacherTexts.publishing : whatToPress(code !== null)}
            </button>
          )
        )}
      </div>
      {code && (
        <Sharing
          // Publishing tells which code the class has, so any doubt about it is over.
          key={publication.timesPublished}
          classId={props.classId}
          address={props.address}
          code={code}
          isPublishing={isWaiting}
          onReplaced={publication.setCode}
        />
      )}
    </section>
  );
}

function whatStudentsSee(went: Went, hasCode: boolean): string {
  if (went === "well") return teacherTexts.visible;
  if (went === "refused") return teacherTexts.notPublished;
  if (went === "unknown") return teacherTexts.maybePublished;
  return hasCode ? teacherTexts.outdated : teacherTexts.hidden;
}

const isWrong = (went: Went) => went === "refused" || went === "unknown";

const whatToPress = (hasCode: boolean) =>
  hasCode ? teacherTexts.publishAgain : teacherTexts.publish;

import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { toast } from "sonner";
import { isSameRoom } from "../../../../../room/moving";
import type { PlannerData, Seats } from "../../../../../server/planner";
import { teacherTexts } from "../../../../../texts/teacher";
import { spacedCode } from "../_lib/spaced-code";
import { useNewCode } from "../_lib/use-new-code";
import styles from "./publishing.module.css";
import { Sharing } from "./sharing";

type Props = {
  classId: number;
  address: string | null;
  /** False while someone waits for a seat. What was published can still be shared. */
  canPublish: boolean;
  seats: Seats;
  tables: PlannerData["tables"];
  publishPlan: () => Promise<string | null>;
  /** What the students could see when the page was opened. */
  published: PlannerData["published"];
};

/** What the students see: who sits where, and how the tables stand. */
type Drawing = Pick<Props, "seats" | "tables">;
const isSame = (one: Drawing | null, other: Drawing) =>
  one?.seats === other.seats && isSameRoom(one.tables, other.tables);

/** How it went the last time, and with which plan. It says nothing about a newer one. */
type Attempt = { drawing: Drawing; went: "on its way" | "well" | "refused" | "unknown" };
type Went = Attempt["went"] | "not tried";

function usePublication(props: Props) {
  const { classId, seats, tables, publishPlan, published } = props;
  const drawing: Drawing = { seats, tables };
  const [code, setCode] = useState(published?.code ?? null);
  const newCode = useNewCode(classId, code, setCode);
  const [attempt, setAttempt] = useState<Attempt | null>(null);
  /** The plan that the students see. Null if it isn't one from this page, or if nobody knows. */
  const [visible, setVisible] = useState(published?.isNewest ? drawing : null);
  const button = useRef<HTMLButtonElement>(null);
  const link = useRef<HTMLAnchorElement>(null);

  const isVisible = isSame(visible, drawing);
  const went: Went =
    attempt && isSame(attempt.drawing, drawing) ? attempt.went : isVisible ? "well" : "not tried";
  const isWaiting = attempt?.went === "on its way";

  async function publish() {
    if (isWaiting || newCode.isWaiting) return;
    setAttempt({ drawing, went: "on its way" });
    const answer = await publishPlan();
    // Without an answer it may have worked all the same, so don't say that it didn't.
    if (answer === "no answer") {
      setAttempt({ drawing, went: "unknown" });
      setVisible(null);
      toast.error(teacherTexts.publishNoReply, { id: "publication" });
      return;
    }
    if (answer === null) {
      setAttempt({ drawing, went: "refused" });
      toast.error(teacherTexts.publishRefused, { id: "publication" });
      return;
    }
    const hadFocus = document.activeElement === button.current;
    flushSync(() => {
      setCode(answer);
      newCode.settle();
      setAttempt({ drawing, went: "well" });
      setVisible(drawing);
    });
    toast.success(teacherTexts.publishSuccess, { id: "publication" });
    // The button is gone now, and the keyboard needs somewhere to be.
    if (hadFocus) link.current?.focus();
  }

  return { code, newCode, went, isWaiting, publish, button, link };
}

/** Tells what the students can see, and lets the teacher show them the plan on the screen. */
export function Publishing(props: Props) {
  const { code, newCode, went, isWaiting, ...publication } = usePublication(props);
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
              aria-disabled={isWaiting || newCode.isWaiting}
              onClick={publication.publish}
            >
              {isWaiting ? teacherTexts.publishing : whatToPress(code !== null)}
            </button>
          )
        )}
      </div>
      {code && (
        <Sharing address={props.address} code={code} newCode={newCode} isPublishing={isWaiting} />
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

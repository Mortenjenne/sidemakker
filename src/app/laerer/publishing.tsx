import { useState } from "react";
import type { PlannerData, Seats } from "../../server/planner";
import { texts } from "../../texts";
import { publishPlan } from "./publish-plan";

type Props = {
  classId: number;
  seats: Seats;
  /** What the students could see when the page was opened. */
  published: PlannerData["published"];
  /** True if the plan has changed since the page was opened. */
  hasChanged: boolean;
};

/** Tells what the students can see, and lets the teacher show them the plan on the screen. */
export function Publishing({ classId, seats, published, hasChanged }: Props) {
  const [code, setCode] = useState(published?.code ?? null);
  const [visible, setVisible] = useState<Seats | null>(null);
  const [doing, setDoing] = useState<"nothing" | "publishing" | "failed">("nothing");

  // Before anything is published here, the server knows best.
  const isVisible = visible ? visible === seats : !hasChanged && (published?.isNewest ?? false);

  async function publish() {
    setDoing("publishing");
    const answer = await publishPlan({ classId, seats }).catch(() => null);
    setDoing(answer ? "nothing" : "failed");
    if (!answer) return;
    setCode(answer);
    setVisible(seats);
  }

  return (
    <section className="publishing" aria-label={texts.planner.publish}>
      <div className="visible-to">
        <p role="status">
          {isVisible
            ? texts.planner.visible
            : code
              ? texts.planner.outdated
              : texts.planner.hidden}
        </p>
        {!isVisible && (
          <button className="press small" disabled={doing === "publishing"} onClick={publish}>
            {doing === "publishing"
              ? texts.planner.publishing
              : code
                ? texts.planner.publishAgain
                : texts.planner.publish}
          </button>
        )}
      </div>
      {doing === "failed" && <p role="alert">{texts.planner.notPublished}</p>}
      {code && (
        <div className="code-card">
          <span>{texts.planner.code}</span>
          <strong>{`${code.slice(0, 4)} ${code.slice(4)}`}</strong>
          <a href={`/plan/${code}`} target="_blank">
            {texts.planner.open}
          </a>
        </div>
      )}
    </section>
  );
}

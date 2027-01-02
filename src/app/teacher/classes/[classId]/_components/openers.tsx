import type { Ref } from "react";
import { teacherTexts } from "../../../../../texts/teacher";
import { DeskIcon } from "../../../_components/desk-icon";
import { showAddress } from "../../../_lib/addresses";
import type { Saving } from "../_lib/use-saving";
import styles from "./openers.module.css";

type Props = {
  classId: number;
  /** True when everyone has a seat, so the plan can be played too. */
  canPublish: boolean;
  plan: { saving: Saving };
  standing: { saving: Saving; isStale: boolean };
  ref: Ref<HTMLButtonElement>;
  /** Null while the plan is being published. */
  onMoveTables: (() => void) | null;
};

/** What the plan can be used for: shown to the class, or arranged in another way. */
export function Openers(props: Props) {
  const { classId, canPublish, plan, standing, ref, onMoveTables } = props;
  const isSaved = plan.saving === "saved" && standing.saving === "saved" && !standing.isStale;
  return (
    <div className={styles.openers}>
      {canPublish && <ShowClass address={showAddress(classId)} isSaved={isSaved} />}
      <MoveTables ref={ref} onOpen={onMoveTables} />
    </div>
  );
}

/**
 * Opens the show in a tab of its own, so that the class never sees the planner. It waits until the plan
 * is saved, because the show plays the one on the server.
 */
function ShowClass({ address, isSaved }: { address: string; isSaved: boolean }) {
  return (
    <button
      type="button"
      className={`press workspace-action secondary ${styles.opener}`}
      aria-disabled={!isSaved}
      onClick={() => isSaved && window.open(address, "_blank", "noopener")}
    >
      <DeskIcon name="show" />
      {teacherTexts.showClass}
    </button>
  );
}

/** To where the tables are moved. On a phone it is right below the room. */
function MoveTables({ ref, onOpen }: { ref: Ref<HTMLButtonElement>; onOpen: (() => void) | null }) {
  return (
    <button
      ref={ref}
      className={`press workspace-action secondary ${styles.opener}`}
      aria-disabled={onOpen === null}
      onClick={() => onOpen?.()}
    >
      <DeskIcon name="tables" />
      {teacherTexts.tables.open}
    </button>
  );
}

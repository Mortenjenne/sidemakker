import type { CSSProperties, ReactNode } from "react";
import type { Room } from "../../../../../room/room";
import { teacherTexts } from "../../../../../texts/teacher";
import { DeskIcon } from "../../../_components/desk-icon";
import { mark } from "../_lib/mark";
import styles from "./plan-drawing.module.css";

type Props = {
  room: Room;
  title: string;
  /** True if it is clear without the title, so only a screen reader says it. */
  isTitleHidden?: boolean;
  /** The line under the title, if there is something to say. It is read aloud when it changes. */
  line: string | null;
  /** True if the line is about something that is wrong. */
  isWrong?: boolean;
  /** Null when there is nothing to take back. The button stays, so nothing moves. */
  onUndo: (() => void) | null;
  /** What a screen reader says about how to get around. */
  help: string;
  /** What is going on in the drawing, for its stylesheet. */
  state: Record<`data-${string}`, boolean>;
  children: ReactNode;
  /** One that belongs to the drawing, below it. */
  button?: ReactNode;
};

/** What is around the teacher's drawing of the room, for the students as well as for the tables. */
export function RoomFigure(props: Props) {
  const { room, title, isTitleHidden, line, isWrong = false, onUndo } = props;
  const { help, state, children, button } = props;
  const marks = Object.fromEntries(Object.entries(state).map(([name, isOn]) => [name, mark(isOn)]));
  return (
    <figure className={styles.room}>
      <figcaption className={styles.caption}>
        <div>
          <h2 className={isTitleHidden ? styles.heard : undefined}>{title}</h2>
          <p aria-live="polite" className={isWrong ? styles.broken : undefined}>
            {line}
          </p>
        </div>
        <button
          type="button"
          className="press workspace-action secondary"
          aria-disabled={onUndo === null}
          aria-keyshortcuts="Control+Z Meta+Z"
          title={teacherTexts.moving.undoKey}
          onClick={() => onUndo?.()}
        >
          <DeskIcon name="undo" />
          {teacherTexts.moving.undo}
        </button>
      </figcaption>
      <div
        className={styles.sheet}
        style={measures(room)}
        role="group"
        aria-label={title}
        aria-description={help}
        {...marks}
      >
        {children}
      </div>
      {button && <div className={styles.button}>{button}</div>}
    </figure>
  );
}

const measures = ({ width, depth }: Room) =>
  ({
    "--shape": width / depth,
    "--metre-x": `${10_000 / width}%`,
    "--metre-y": `${10_000 / depth}%`,
  }) as CSSProperties;

import type { ReactNode } from "react";
import { texts } from "../../../texts";
import { isClassNumber, type Problem, STUDENTS_TAB } from "../teacher-page";
import styles from "./login.module.css";

export type OnTheWay = Record<"klasse" | "fane", string | string[] | undefined>;

/** What every box on the desk has. */
export const boxWith = (problem: Problem | undefined) => ({
  // The stylesheet asks for a placeholder that nobody sees, to know if a box is empty.
  placeholder: " ",
  "aria-invalid": problem !== undefined,
  "aria-describedby": "help",
});

/** A form that lies on the teacher's desk, and remembers which page was asked for. */
export function Desk(props: {
  action: string;
  to: OnTheWay;
  isRefused: boolean;
  problem: Problem | undefined;
  hint: string;
  children: ReactNode;
  below?: ReactNode;
}) {
  const { klasse, fane } = props.to;
  return (
    // The browser's own messages are in the computer's language, so we give ours instead.
    <form method="post" action={props.action} noValidate>
      {isClassNumber(klasse) && <input type="hidden" name="klasse" value={klasse} />}
      {fane === STUDENTS_TAB && <input type="hidden" name="fane" value={fane} />}
      <div className={props.isRefused ? `${styles.desk} ${styles.refused}` : styles.desk}>
        {props.children}
      </div>
      <div id="help" className={styles.help}>
        {props.problem ? <p role="alert">{texts.login[props.problem]}</p> : <p>{props.hint}</p>}
      </div>
      {props.below}
    </form>
  );
}

/** Sends the form. */
export function Arrow({ label }: { label: string }) {
  return (
    <button className="press" aria-label={label}>
      <svg viewBox="0 0 20 20" aria-hidden="true">
        <path d="M3.5 10h13M11 4.5 16.5 10 11 15.5" />
      </svg>
    </button>
  );
}

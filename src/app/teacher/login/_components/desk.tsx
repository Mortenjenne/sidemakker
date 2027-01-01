import type { ReactNode } from "react";
import { texts } from "../../../../texts";
import { isTeacherPage } from "../../_lib/addresses";
import type { Problem } from "../../_lib/login-answer";
import styles from "./login.module.css";

/** What every box on the desk has. */
export const boxWith = (problem: Problem | undefined) => ({
  "aria-invalid": problem !== undefined,
  "aria-describedby": "help",
});

/** A form that lies on the teacher's desk, and remembers which page was asked for. */
export function Desk(props: {
  action: string;
  /** The page that was asked for. */
  to: string | string[] | undefined;
  isRefused: boolean;
  problem: Problem | undefined;
  hint: string;
  submitLabel: string;
  children: ReactNode;
  below?: ReactNode;
}) {
  return (
    // The browser's own messages are in the computer's language, so we give ours instead.
    <form method="post" action={props.action} noValidate>
      {isTeacherPage(props.to) && <input type="hidden" name="to" value={props.to} />}
      <div className={props.isRefused ? `${styles.desk} ${styles.refused}` : styles.desk}>
        {props.children}
      </div>
      <button className={`press workspace-action ${styles.submit}`}>{props.submitLabel}</button>
      <div id="help" className={styles.help}>
        {props.problem ? <p role="alert">{texts.login[props.problem]}</p> : <p>{props.hint}</p>}
      </div>
      {props.below}
    </form>
  );
}

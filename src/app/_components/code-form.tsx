"use client";

import { useActionState, useEffect, useRef } from "react";
import { texts } from "../../texts";
import styles from "./code-form.module.css";
import { findPlan } from "../_lib/find-plan";

/** The box and the button are two seats side by side at one table. */
export function CodeForm() {
  const [answer, send, waiting] = useActionState(findPlan, null);
  const box = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (answer) box.current?.focus();
  }, [answer]);

  return (
    <form action={send}>
      <div className={styles.table}>
        <div className={styles.seat}>
          <label htmlFor="code">{texts.start.code}</label>
          <input
            ref={box}
            id="code"
            name="code"
            defaultValue={answer?.typed}
            maxLength={40}
            readOnly={waiting}
            autoFocus={answer !== null}
            autoComplete="off"
            autoCapitalize="characters"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="go"
            aria-invalid={answer !== null}
            aria-describedby="help"
          />
        </div>
        <div className={styles.seat}>
          <button className="press" disabled={waiting}>
            {texts.start.find}
          </button>
        </div>
      </div>
      <div id="help" className={styles.help}>
        {/* Gone while waiting, so a second wrong code is seen, and read aloud, as a new answer. */}
        {!waiting &&
          (answer ? <p role="alert">{texts.start[answer.problem]}</p> : <p>{texts.start.hint}</p>)}
      </div>
    </form>
  );
}

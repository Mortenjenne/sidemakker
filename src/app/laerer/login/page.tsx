import type { Metadata } from "next";
import { cookies } from "next/headers";
import { TYPED_EMAIL } from "../../../server/teacher";
import { texts } from "../../../texts";
import { Room } from "../../room";
import { isClassNumber, PROBLEMS, STUDENTS_TAB } from "../teacher-page";
import styles from "./login.module.css";

export const metadata: Metadata = { title: `${texts.login.enter} · ${texts.name}` };

/**
 * Shown by the door instead of the page that was asked for: the teacher's desk, in front of the
 * class. An ordinary form without any script, so the password goes straight to the server.
 */
export default async function LoginPage({ searchParams }: PageProps<"/laerer/login">) {
  const { klasse, fane, problem: sent } = await searchParams;
  const problem = PROBLEMS.find((known) => known === sent);
  const email = (await cookies()).get(TYPED_EMAIL)?.value ?? "";
  // The stylesheet asks for a placeholder that nobody sees, to know if a box is empty.
  const box = {
    placeholder: " ",
    "aria-invalid": problem !== undefined,
    "aria-describedby": "help",
  };
  return (
    <div className={styles.login}>
      <Room title={texts.login.title}>
        {/* The browser's own messages are in the computer's language, so we give ours instead. */}
        <form method="post" action="/laerer/login/check" noValidate>
          {isClassNumber(klasse) && <input type="hidden" name="klasse" value={klasse} />}
          {fane === STUDENTS_TAB && <input type="hidden" name="fane" value={fane} />}
          <div className={problem === "wrong" ? `${styles.desk} ${styles.refused}` : styles.desk}>
            <div className={styles.line}>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="username"
                defaultValue={email}
                autoFocus={!email}
                {...box}
              />
              <label htmlFor="email">{texts.login.email}</label>
            </div>
            <div className={styles.line}>
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                autoFocus={Boolean(email)}
                enterKeyHint="go"
                {...box}
              />
              <label htmlFor="password">{texts.login.password}</label>
              <Arrow />
            </div>
          </div>
          <Help problem={problem} />
        </form>
      </Room>
    </div>
  );
}

function Help({ problem }: { problem: (typeof PROBLEMS)[number] | undefined }) {
  return (
    <div id="help" className={styles.help}>
      {problem ? <p role="alert">{texts.login[problem]}</p> : <p>{texts.login.hint}</p>}
    </div>
  );
}

/** Sends the form. */
function Arrow() {
  return (
    <button className="press" aria-label={texts.login.enter}>
      <svg viewBox="0 0 20 20" aria-hidden="true">
        <path d="M3.5 10h13M11 4.5 16.5 10 11 15.5" />
      </svg>
    </button>
  );
}

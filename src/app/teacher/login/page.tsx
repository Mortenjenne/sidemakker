import type { Metadata } from "next";
import { cookies, headers } from "next/headers";
import { isWaiting, TYPED_EMAIL } from "../../../server/teacher";
import { texts } from "../../../texts";
import { Room } from "../../_components/room";
import { CHECK_CODE, CHECK_PASSWORD } from "../_lib/addresses";
import { type Problem, PROBLEMS } from "../_lib/login-answer";
import { boxWith, Desk } from "./_components/desk";
import styles from "./_components/login.module.css";

export const metadata: Metadata = { title: `${texts.login.enter} · ${texts.name}` };

/** These are about a code. Without the cookie that waits for one, it has been too long. */
const ABOUT_CODES: (Problem | undefined)[] = ["digits", "code", "pause"];

type Step = { to: string | string[] | undefined; problem: Problem | undefined };

/**
 * Shown by the door instead of the page that was asked for: the teacher's desk, in front of the
 * class. Ordinary forms without any script, so the password goes straight to the server. On a new
 * device the code from the phone is asked for afterwards, on the same desk.
 */
export default async function LoginPage({ searchParams }: PageProps<"/teacher/login">) {
  const { to, problem: sent } = await searchParams;
  const problem = PROBLEMS.find((known) => known === sent);
  const needsCode = isWaiting(await headers());
  return (
    <div className={styles.login}>
      <Room title={needsCode ? texts.login.confirm.title : texts.login.title}>
        {needsCode ? (
          <CodeStep to={to} problem={problem} />
        ) : (
          <PasswordStep to={to} problem={ABOUT_CODES.includes(problem) ? "late" : problem} />
        )}
      </Room>
    </div>
  );
}

async function PasswordStep({ to, problem }: Step) {
  const email = (await cookies()).get(TYPED_EMAIL)?.value ?? "";
  const box = boxWith(problem);
  return (
    <Desk
      action={CHECK_PASSWORD}
      to={to}
      isRefused={problem === "wrong"}
      problem={problem}
      hint={texts.login.hint}
      submitLabel={texts.login.enter}
    >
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
      </div>
    </Desk>
  );
}

function CodeStep({ to, problem }: Step) {
  const { confirm } = texts.login;
  return (
    <Desk
      action={CHECK_CODE}
      to={to}
      isRefused={problem === "code"}
      problem={problem}
      hint={confirm.hint}
      submitLabel={confirm.enter}
      below={
        // After the arrow, because Enter presses the first button in the form.
        <button className={styles.again} name="again" value="yes">
          {confirm.again}
        </button>
      }
    >
      <div className={styles.line}>
        <input
          id="code"
          name="code"
          inputMode="numeric"
          autoComplete="one-time-code"
          autoFocus
          enterKeyHint="go"
          {...boxWith(problem)}
        />
        <label htmlFor="code">{confirm.code}</label>
      </div>
    </Desk>
  );
}

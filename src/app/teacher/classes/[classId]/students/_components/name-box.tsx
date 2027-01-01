import { useId, useRef, useState, type KeyboardEvent, type SyntheticEvent } from "react";
import { flushSync } from "react-dom";
import { findNames } from "../../../../../../names/names";
import { whatIsWrong, type WrongName } from "../../../../../../names/one-name";
import { teacherTexts } from "../../../../../../texts/teacher";
import { useIsReady } from "../../../../_lib/use-is-ready";
import styles from "./students.module.css";

const texts = teacherTexts.students;
const nameTexts = teacherTexts.newClass;

type Props = {
  label: string;
  /** The name that is being corrected. */
  current?: string;
  /** Everyone else in the class. */
  others: string[];
  submit: string;
  /** Gives what is wrong, or null when it is saved. */
  save: (name: string) => Promise<string | null>;
  onSaved?: () => void;
  onCancel?: () => void;
};

type Problem = { text: string; name?: string; suggestion?: string };

function useNameBox({ current = "", others, save, onSaved }: Props) {
  const [text, setText] = useState(current);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [isSaving, setSaving] = useState(false);
  const box = useRef<HTMLInputElement>(null);

  function write(newText: string) {
    setText(newText);
    setProblem(null);
  }

  function stop(found: Problem) {
    flushSync(() => setProblem(found));
    box.current?.focus();
    // What is wrong stands below the box, which can be at the very bottom of the screen.
    box.current?.form?.scrollIntoView({ block: "nearest" });
  }

  /** `kept` is a name of several words that the teacher has said is a first name. */
  async function send(written: string, kept = current) {
    if (isSaving) return;
    const found = findNames(written);
    const name = found[0]?.name;
    if (name === undefined) return stop({ text: nameTexts.noStudents });
    if (found.length > 1) return stop({ text: texts.oneAtATime });
    const wrong = whatIsWrong(name, others, new Set([kept]));
    if (wrong) return stop(explain(wrong, name));
    setSaving(true);
    const refusal = name === current ? null : await save(name);
    setSaving(false);
    if (refusal !== null) return stop({ text: refusal });
    write("");
    box.current?.focus();
    onSaved?.();
  }

  return { text, write, problem, isSaving, box, send };
}

function explain(wrong: WrongName, name: string): Problem {
  if (wrong.kind === "other alike") return { text: texts.otherAlike(wrong.name) };
  if (wrong.kind === "alike") return { text: nameTexts.alike };
  if (wrong.kind === "too long") return { text: nameTexts.tooLong };
  return { text: nameTexts.fullName, name, suggestion: wrong.suggestion ?? name };
}

/** A box for one name. It asks about the name before it is saved, as when a class is made. */
export function NameBox(props: Props) {
  const { label, current, submit, onCancel } = props;
  const { text, write, problem, isSaving, box, send } = useNameBox(props);
  const isReady = useIsReady();
  const id = useId();

  function onSubmit(event: SyntheticEvent) {
    event.preventDefault();
    void send(text);
  }
  function onKeyDown(event: KeyboardEvent) {
    if (event.key === "Escape") onCancel?.();
  }

  return (
    <form className={styles.nameBox} onSubmit={onSubmit} onKeyDown={onKeyDown} autoComplete="off">
      <label htmlFor={id}>{label}</label>
      <div className={styles.line}>
        {/* Without a name, and never sent away to be spelled. See the boxes for a new class. */}
        <input
          ref={box}
          id={id}
          spellCheck={false}
          autoCorrect="off"
          autoCapitalize="words"
          // The teacher has just pressed the button that opens this box.
          autoFocus={current !== undefined}
          value={text}
          readOnly={!isReady || isSaving}
          aria-invalid={problem !== null}
          aria-describedby={problem ? `${id}-problem` : undefined}
          onChange={({ target }) => write(target.value)}
        />
        <button className={styles.choice} disabled={!isReady} aria-disabled={isSaving}>
          {submit}
        </button>
        {onCancel && (
          <button type="button" className={styles.choice} onClick={onCancel}>
            {texts.cancel}
          </button>
        )}
      </div>
      {problem && (
        <p id={`${id}-problem`} role="alert">
          {problem.text}
        </p>
      )}
      <Choices problem={problem} onChoose={(name) => void send(name, name)} />
    </form>
  );
}

/** What can be done about a full name. */
function Choices(props: { problem: Problem | null; onChoose: (name: string) => void }) {
  const { name, suggestion } = props.problem ?? {};
  if (name === undefined || suggestion === undefined) return null;
  return (
    <div className={styles.line}>
      <button type="button" className={styles.choice} onClick={() => props.onChoose(suggestion)}>
        {nameTexts.use(suggestion)}
      </button>
      <button type="button" className={styles.choice} onClick={() => props.onChoose(name)}>
        {nameTexts.keep(name)}
      </button>
    </div>
  );
}

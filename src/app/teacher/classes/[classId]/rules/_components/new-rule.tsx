import { useId, useRef, useState, type SyntheticEvent } from "react";
import { flushSync } from "react-dom";
import { KINDS } from "../../../../../../seating/pairs";
import type { Student } from "../../../../../../server/planner";
import type { Rule } from "../../../../../../server/rules";
import { teacherTexts } from "../../../../../../texts/teacher";
import { isStillIn } from "../../_lib/focus";
import styles from "./new-rule.module.css";

const texts = teacherTexts.rules;

type Props = {
  students: Student[];
  /** Gives what is wrong, or null when it is saved. */
  add: (rule: Rule) => Promise<string | null>;
};

function useNewRule({ add }: Props) {
  const [one, setOne] = useState("");
  const [other, setOther] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const [isSaving, setSaving] = useState(false);
  const form = useRef<HTMLFormElement>(null);

  function stop(why: string) {
    flushSync(() => setProblem(why));
    form.current?.scrollIntoView({ block: "nearest" });
  }

  async function send(kind: Rule["kind"]) {
    if (isSaving) return;
    if (!one || !other) return stop(texts.chooseTwo);
    setSaving(true);
    const refusal = await add({ kind, pair: [one, other] });
    setSaving(false);
    if (refusal !== null) return stop(refusal);
    setOne("");
    setOther("");
    setProblem(null);
    // Ready for the next rule, unless the teacher has gone on to something else.
    if (isStillIn(form.current)) form.current?.querySelector("select")?.focus();
  }

  /** What is on its way to the server can't be changed. */
  const choose = (set: (student: string) => void) => (student: string) => {
    if (isSaving) return;
    set(student);
    setProblem(null);
  };

  return {
    one: { value: one, taken: other, onChoose: choose(setOne) },
    other: { value: other, taken: one, onChoose: choose(setOther) },
    problem,
    isSaving,
    form,
    send,
  };
}

/** Two students are chosen, and then which rule there is about them. */
export function NewRule(props: Props) {
  const { one, other, problem, isSaving, form, send } = useNewRule(props);
  const id = useId();
  const box = { students: props.students, describedBy: problem ? `${id}-problem` : undefined };

  return (
    <form
      ref={form}
      className={styles.newRule}
      autoComplete="off"
      onSubmit={(event: SyntheticEvent) => event.preventDefault()}
    >
      <div className={styles.students}>
        <Choice {...box} {...one} label={texts.first} />
        <Choice {...box} {...other} label={texts.second} />
      </div>
      <div className={styles.kinds}>
        {KINDS.map((kind) => (
          <button
            key={kind}
            type="button"
            className="press workspace-action secondary"
            aria-disabled={isSaving}
            onClick={() => void send(kind)}
          >
            {texts.add[kind]}
          </button>
        ))}
      </div>
      {problem && (
        <p id={`${id}-problem`} role="alert">
          {problem}
        </p>
      )}
    </form>
  );
}

type ChoiceProps = {
  students: Student[];
  label: string;
  value: string;
  /** The one who is chosen in the other box. */
  taken: string;
  describedBy: string | undefined;
  onChoose: (student: string) => void;
};

/** A box with everyone in the class. It has no name, so the browser doesn't remember the choice. */
function Choice({ students, label, value, taken, describedBy, onChoose }: ChoiceProps) {
  return (
    <label>
      {label}
      <select
        value={value}
        aria-describedby={describedBy}
        onChange={({ target }) => onChoose(target.value)}
      >
        <option value="">{texts.choose}</option>
        {students.map(({ id, name }) => (
          <option key={id} value={id} disabled={id === taken}>
            {name}
          </option>
        ))}
      </select>
    </label>
  );
}

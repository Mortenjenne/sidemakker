"use client";

import { useRef, useState, useSyncExternalStore, type Ref, type SyntheticEvent } from "react";
import { flushSync } from "react-dom";
import { MOST_STUDENTS } from "../../../../../names/names";
import { teacherTexts } from "../../../../../texts/teacher";
import { NameCheck } from "./name-check";
import styles from "./new-class.module.css";
import { useNewClass, type Problem } from "../_lib/use-new-class";

const texts = teacherTexts.newClass;

type Made = ReturnType<typeof useNewClass>;

/** Saves the class, and moves the keyboard to where the teacher has to go next. */
function useForm(made: Made) {
  const [problem, setProblem] = useState<Problem | null>(null);
  const nameBox = useRef<HTMLInputElement>(null);
  const studentBox = useRef<HTMLTextAreaElement>(null);
  const check = useRef<HTMLElement>(null);
  const saveButton = useRef<HTMLButtonElement>(null);

  async function save(event: SyntheticEvent) {
    event.preventDefault();
    if (made.isSaving) return;
    setProblem(null);
    const found = await made.save();
    if (!found) return;
    flushSync(() => setProblem(found));
    const places = { name: nameBox, students: studentBox, questions: check, save: saveButton };
    places[found.at].current?.focus();
  }

  /** Changes something, which also answers the last problem. */
  function change(work: () => void) {
    flushSync(() => {
      setProblem(null);
      work();
    });
  }

  /** The button that was pressed may be gone now, and the keyboard needs somewhere to be. */
  function answer(work: () => void) {
    change(work);
    (check.current ?? saveButton.current)?.focus();
  }

  function goTo(place: number) {
    const end = made.found[place]?.end ?? 0;
    studentBox.current?.setSelectionRange(end, end);
    studentBox.current?.focus();
  }

  return { problem, nameBox, studentBox, check, saveButton, save, change, answer, goTo };
}

export function NewClass() {
  const made = useNewClass();
  const { problem, nameBox, studentBox, check, saveButton, ...form } = useForm(made);
  const { save, change, answer, goTo } = form;

  return (
    <main>
      <h1 className={styles.title}>{texts.title}</h1>
      <p className={styles.notice}>{texts.onlyMadeUp}</p>
      <form className={styles.form} onSubmit={save} autoComplete="off">
        <Boxes made={made} change={change} nameBox={nameBox} studentBox={studentBox} />
        <div className={styles.result}>
          <NameCheck
            ref={check}
            questions={made.questions}
            onUse={(chosen) => answer(() => made.useSuggestions(chosen))}
            onKeep={(name) => answer(() => made.keep(name))}
            onCorrect={goTo}
          />
          <Tags made={made} />
        </div>
        <div className={styles.end}>
          <SaveButton ref={saveButton} isSaving={made.isSaving} />
          {problem && <p role="alert">{problem.text}</p>}
        </div>
      </form>
    </main>
  );
}

type BoxesProps = {
  made: Made;
  change: (work: () => void) => void;
  nameBox: Ref<HTMLInputElement>;
  studentBox: Ref<HTMLTextAreaElement>;
};

/**
 * The boxes have no names, so the browser can never put what is in them in an address. Nor may it send
 * the students' names away to have their spelling checked.
 */
function Boxes({ made, change, nameBox, studentBox }: BoxesProps) {
  const isLocked = !useIsReady() || made.isSaving;
  return (
    <div className={styles.boxes}>
      <label htmlFor="class-name">{texts.name}</label>
      <input
        ref={nameBox}
        id="class-name"
        value={made.name}
        readOnly={isLocked}
        onChange={({ target }) => change(() => made.setName(target.value))}
      />
      <label htmlFor="students">{texts.students}</label>
      <p id="students-help">{texts.studentsHelp}</p>
      <textarea
        ref={studentBox}
        id="students"
        aria-describedby="students-help"
        rows={12}
        spellCheck={false}
        autoCorrect="off"
        autoCapitalize="words"
        value={made.text}
        readOnly={isLocked}
        onChange={({ target }) => change(() => made.setText(target.value))}
      />
    </div>
  );
}

/** The names as the app has read them, so a mistake is seen before the class is saved. */
function Tags({ made: { found, questions, isTooMany } }: { made: Made }) {
  const asked = new Set(questions.map(({ place }) => place));
  return (
    <>
      <p role="status" className={styles.count}>
        {isTooMany ? texts.tooMany(MOST_STUDENTS) : found.length > 0 && texts.count(found.length)}
      </p>
      {!isTooMany && found.length > 0 && (
        <ul role="list" className={styles.tags} aria-label={teacherTexts.studentsTab}>
          {found.map(({ name }, place) => (
            <li key={place} data-asked={asked.has(place)}>
              {name}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

const never = () => () => {};

/**
 * False until the page listens. Before that, what is written would be lost: React empties the boxes
 * when it takes over, and the browser would send the form itself.
 */
const useIsReady = () =>
  useSyncExternalStore(
    never,
    () => true,
    () => false,
  );

function SaveButton({ ref, isSaving }: { ref: Ref<HTMLButtonElement>; isSaving: boolean }) {
  const isReady = useIsReady();
  return (
    <button
      ref={ref}
      className="press workspace-action"
      disabled={!isReady}
      aria-disabled={isSaving}
    >
      {isSaving ? texts.saving : texts.save}
    </button>
  );
}

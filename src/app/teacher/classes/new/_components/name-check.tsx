import type { Ref } from "react";
import type { Question } from "../../../../../names/names";
import { teacherTexts } from "../../../../../texts/teacher";
import styles from "./new-class.module.css";

const texts = teacherTexts.newClass;

type Props = {
  ref: Ref<HTMLElement>;
  questions: Question[];
  onUse: (chosen: Question[]) => void;
  onKeep: (name: string) => void;
  /** Goes to where the name stands in the list. */
  onCorrect: (place: number) => void;
};

/** The names that need a look, each with what can be done about it. */
export function NameCheck({ ref, questions, onUse, onKeep, onCorrect }: Props) {
  if (questions.length === 0) return null;
  const withSuggestion = questions.filter(({ suggestion }) => suggestion !== undefined);
  return (
    // The keyboard comes here when a button in it has done its work and is gone.
    <section ref={ref} tabIndex={-1} className={styles.check} aria-labelledby="look">
      <div className={styles.checkTitle}>
        <h2 id="look">{texts.look(questions.length)}</h2>
        {withSuggestion.length > 1 && (
          <button type="button" className={styles.choice} onClick={() => onUse(withSuggestion)}>
            {texts.useAll}
          </button>
        )}
      </div>
      <ul role="list">
        {questions.map((question) => (
          <li key={question.place}>
            <p>
              <strong>{question.name}</strong> {whatIsWrong[question.kind]}
            </p>
            {question.suggestion === undefined ? (
              <button
                type="button"
                className={styles.choice}
                onClick={() => onCorrect(question.place)}
              >
                {texts.correct(question.name)}
              </button>
            ) : (
              <>
                <button type="button" className={styles.choice} onClick={() => onUse([question])}>
                  {texts.use(question.suggestion)}
                </button>
                <button
                  type="button"
                  className={styles.choice}
                  onClick={() => onKeep(question.name)}
                >
                  {texts.keep(question.name)}
                </button>
              </>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Asks about a list where each line may hold a first name and a surname. */
export function ColumnCheck(props: {
  ref: Ref<HTMLElement>;
  onJoin: () => void;
  onKeep: () => void;
}) {
  return (
    <section ref={props.ref} tabIndex={-1} className={styles.check} aria-labelledby="columns">
      <h2 id="columns">{texts.columns}</h2>
      <p>{texts.columnsHelp}</p>
      <div className={styles.checkTitle}>
        <button type="button" className={styles.choice} onClick={props.onJoin}>
          {texts.joinColumns}
        </button>
        <button type="button" className={styles.choice} onClick={props.onKeep}>
          {texts.keepColumns}
        </button>
      </div>
    </section>
  );
}

const whatIsWrong: Record<Question["kind"], string> = {
  "full name": texts.fullName,
  alike: texts.alike,
  "too long": texts.tooLong,
};

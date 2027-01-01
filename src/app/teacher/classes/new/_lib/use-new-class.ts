import { useEffect, useRef, useState } from "react";
import {
  findNames,
  hasColumns,
  joinColumns,
  linesIn,
  LONGEST_NAME,
  MOST_STUDENTS,
  questionsAbout,
  readClassName,
  replaceName,
  type Question,
} from "../../../../../names/names";
import { teacherTexts } from "../../../../../texts/teacher";
import { askServer } from "../../../_lib/ask-server";
import { classAddress, CREATE_CLASS } from "../../../_lib/addresses";

const texts = teacherTexts.newClass;

/** What stops the class from being saved, and where to look. */
export type Problem = { text: string; at: "name" | "students" | "questions" | "save" };

/**
 * The list of students. The text is the only list there is: the names are read from it, and what the
 * app suggests is written back in it.
 */
function useStudentList() {
  const [text, setText] = useState("");
  const [kept, setKept] = useState<ReadonlySet<string>>(new Set());
  const [listed, setListed] = useState<ReadonlySet<string>>(new Set());

  const found = findNames(text);
  const names = found.map(({ name }) => name);
  const isTooMany = names.length > MOST_STUDENTS;
  // Asked first, because the names may be something else afterwards.
  const isInColumns = hasColumns(text, listed);
  const questions = isTooMany || isInColumns ? [] : questionsAbout(names, kept);

  return {
    text,
    setText,
    found,
    names,
    isTooMany,
    isInColumns,
    questions,
    /** Uses what the app suggests for these names. The others stay as they are. */
    applySuggestions: (chosen: Question[]) =>
      setText(
        chosen.reduce(
          (all, { place, suggestion }) =>
            suggestion === undefined ? all : replaceName(all, place, suggestion),
          text,
        ),
      ),
    keep: (several: string) => setKept(new Set([...kept, several])),
    joinColumns: () => setText(joinColumns(text)),
    /** The teacher says that every line holds nothing but first names. */
    keepColumns: () => setListed(new Set([...listed, ...linesIn(text)])),
  };
}

/** The class that the teacher is writing, until it is made. */
export function useNewClass() {
  const [name, setName] = useState("");
  const [isSaving, setSaving] = useState(false);
  const students = useStudentList();
  const isMade = useAskBeforeLeaving(name !== "" || students.text !== "");

  /** Gives what is wrong, or null when the class is made and its page is on the way. */
  async function save(): Promise<Problem | null> {
    const className = readClassName(name);
    const problem = problemWith(className, students);
    if (problem) return problem;
    setSaving(true);
    const answer = await sendClass(className, students.names);
    if (typeof answer === "number") {
      isMade.current = true;
      // Back must not lead to a form for a class that is made already.
      location.replace(classAddress(answer));
      return null;
    }
    setSaving(false);
    if (answer === "taken") return { text: texts.taken, at: "name" };
    return { text: answer === null ? texts.refused : texts.noAnswer, at: "save" };
  }

  return { name, setName, students, isSaving, save };
}

const sendClass = (name: string, students: string[]) =>
  askServer<number | "taken">(CREATE_CLASS, { name, students });

function problemWith(
  name: string,
  { names, questions, isTooMany, isInColumns }: ReturnType<typeof useStudentList>,
): Problem | null {
  if (name === "") return { text: texts.noName, at: "name" };
  if (name.length > LONGEST_NAME) return { text: texts.longName, at: "name" };
  if (names.length === 0) return { text: texts.noStudents, at: "students" };
  if (isInColumns) return { text: texts.lookFirst, at: "questions" };
  if (isTooMany) return { text: texts.tooMany(MOST_STUDENTS), at: "students" };
  return questions.length > 0 ? { text: texts.lookFirst, at: "questions" } : null;
}

/** The browser asks before the page is closed with something written on it, until the class is made. */
function useAskBeforeLeaving(hasText: boolean) {
  const isMade = useRef(false);
  useEffect(() => {
    if (!hasText) return;
    const ask = (event: BeforeUnloadEvent) => {
      if (!isMade.current) event.preventDefault();
    };
    window.addEventListener("beforeunload", ask);
    return () => window.removeEventListener("beforeunload", ask);
  }, [hasText]);
  return isMade;
}

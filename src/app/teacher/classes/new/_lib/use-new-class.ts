import { useEffect, useRef, useState } from "react";
import {
  findNames,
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

/** What the teacher has written so far. The text is the only list there is: the names are read from it. */
export function useNewClass() {
  const [name, setName] = useState("");
  const [text, setText] = useState("");
  const [kept, setKept] = useState<ReadonlySet<string>>(new Set());
  const [isSaving, setSaving] = useState(false);
  const isMade = useAskBeforeLeaving(name !== "" || text !== "");

  const found = findNames(text);
  const names = found.map((each) => each.name);
  const isTooMany = names.length > MOST_STUDENTS;
  const questions = isTooMany ? [] : questionsAbout(names, kept);

  /** Uses what the app suggests for these names. The others stay as they are. */
  function useSuggestions(chosen: Question[]) {
    setText(
      chosen.reduce(
        (all, { place, suggestion }) =>
          suggestion === undefined ? all : replaceName(all, place, suggestion),
        text,
      ),
    );
  }

  /** Gives what is wrong, or null when the class is made and its page is on the way. */
  async function save(): Promise<Problem | null> {
    const className = readClassName(name);
    const problem = problemWith(className, names.length, questions.length);
    if (problem) return problem;
    setSaving(true);
    const answer = await sendClass(className, names);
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

  return {
    name,
    setName,
    text,
    setText,
    found,
    questions,
    isTooMany,
    isSaving,
    save,
    useSuggestions,
    keep: (several: string) => setKept(new Set([...kept, several])),
  };
}

const sendClass = (name: string, students: string[]) =>
  askServer<number | "taken">(CREATE_CLASS, { name, students });

function problemWith(name: string, students: number, questions: number): Problem | null {
  if (name === "") return { text: texts.noName, at: "name" };
  if (name.length > LONGEST_NAME) return { text: texts.longName, at: "name" };
  if (students === 0) return { text: texts.noStudents, at: "students" };
  if (students > MOST_STUDENTS) return { text: texts.tooMany(MOST_STUDENTS), at: "students" };
  return questions > 0 ? { text: texts.lookFirst, at: "questions" } : null;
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

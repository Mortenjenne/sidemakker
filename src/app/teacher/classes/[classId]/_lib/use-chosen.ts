import { useEffect, useEffectEvent, useState } from "react";
import type { StudentId } from "../../../../../seating/pairs";
import { teacherTexts } from "../../../../../texts/teacher";

const texts = teacherTexts.moving;

/** The student who gets the next seat that is pressed, and what a screen reader says on the way. */
export function useChosen(nameOf: (student: StudentId) => string) {
  const [chosen, setChosen] = useState<StudentId | null>(null);
  // Counted, so the same words twice are read twice.
  const [news, setNews] = useState({ text: "", count: 0 });
  const tell = (text: string) => setNews(({ count }) => ({ text, count: count + 1 }));

  function choose(student: StudentId) {
    setChosen(student);
    tell(`${texts.chosen(nameOf(student))} ${texts.chooseSeat}.`);
  }

  /** The buttons about the student are about to go, and the keyboard needs somewhere to be. */
  function leaveBar() {
    if (!document.activeElement?.closest("[data-about-chosen]")) return;
    document.querySelector<HTMLElement>(`[data-student="${chosen}"]`)?.focus();
  }

  function cancel() {
    leaveBar();
    setChosen(null);
    tell(texts.cancelled);
  }

  function forget() {
    leaveBar();
    setChosen(null);
  }

  const isOn = chosen !== null;
  const onEscape = useEffectEvent(cancel);
  useEffect(() => {
    if (!isOn) return;
    const listen = ({ key }: KeyboardEvent) => void (key === "Escape" && onEscape());
    window.addEventListener("keydown", listen);
    return () => window.removeEventListener("keydown", listen);
  }, [isOn]);

  return { chosen, choose, cancel, forget, news, tell };
}

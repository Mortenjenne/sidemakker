"use client";

import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import type { Student } from "../../../../../../server/planner";
import { teacherTexts } from "../../../../../../texts/teacher";
import { DeskIcon } from "../../../../_components/desk-icon";
import { Notifications } from "../../../../_components/notifications";
import { useIsReady } from "../../../../_lib/use-is-ready";
import { useStudents } from "../_lib/use-students";
import { NameBox } from "./name-box";
import styles from "./students.module.css";

const texts = teacherTexts.students;

type Props = {
  classId: number;
  students: Student[];
  /** If what the students can see is how the class is now. Null if they can't see anything. */
  published: "newest" | "old" | null;
};

export function Students({ classId, students: atFirst, published }: Props) {
  const { students, hasChanged, add, rename, remove } = useStudents(classId, atFirst);
  const title = useRef<HTMLHeadingElement>(null);
  const isOutdated = published === "old" || (published !== null && hasChanged);
  const namesBut = (id?: string) =>
    students.filter((student) => student.id !== id).map(({ name }) => name);

  async function removeAndMoveOn(id: string) {
    // The button is gone afterwards. From the title, the undo is the next stop for the keyboard.
    if (await remove(id)) title.current?.focus({ preventScroll: true });
  }

  return (
    <main className={styles.page}>
      <div className={styles.title}>
        <h2 ref={title} tabIndex={-1}>
          {teacherTexts.studentsTab}
        </h2>
        <span>{students.length}</span>
      </div>
      <Notifications />
      <p role="status" className={styles.outdated}>
        {isOutdated && texts.outdated}
      </p>
      {students.length === 0 ? (
        <p>{teacherTexts.noStudents}</p>
      ) : (
        <ul role="list" aria-label={teacherTexts.studentsTab} className={styles.students}>
          {students.map(({ id, name }) => (
            <Row
              key={id}
              name={name}
              others={namesBut(id)}
              rename={(newName) => rename(id, newName)}
              remove={() => void removeAndMoveOn(id)}
            />
          ))}
        </ul>
      )}
      <NameBox label={texts.add} others={namesBut()} submit={texts.addButton} save={add} />
      <p className={styles.help}>{texts.protectedName}</p>
    </main>
  );
}

type RowProps = {
  name: string;
  others: string[];
  rename: (name: string) => Promise<string | null>;
  remove: () => void;
};

/** A student, whose name can be changed where it stands. */
function Row({ name, others, rename, remove }: RowProps) {
  const [isOpen, setOpen] = useState(false);
  const isReady = useIsReady();
  const opener = useRef<HTMLButtonElement>(null);

  function close() {
    flushSync(() => setOpen(false));
    opener.current?.focus();
  }

  if (isOpen) {
    return (
      <li>
        <NameBox
          label={texts.newName(name)}
          current={name}
          others={others}
          submit={texts.save}
          save={rename}
          onSaved={close}
          onCancel={close}
        />
      </li>
    );
  }
  return (
    <li>
      <span>{name}</span>
      <button
        ref={opener}
        type="button"
        className={styles.icon}
        disabled={!isReady}
        aria-label={texts.rename(name)}
        title={texts.rename(name)}
        onClick={() => setOpen(true)}
      >
        <DeskIcon name="rename" />
      </button>
      <button
        type="button"
        className={styles.icon}
        disabled={!isReady}
        aria-label={texts.remove(name)}
        title={texts.remove(name)}
        onClick={remove}
      >
        <DeskIcon name="remove" />
      </button>
    </li>
  );
}

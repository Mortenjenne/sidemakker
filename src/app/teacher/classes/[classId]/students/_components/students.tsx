"use client";

import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import type { Published } from "../../../../../../server/classes";
import type { Student } from "../../../../../../server/planner";
import { teacherTexts } from "../../../../../../texts/teacher";
import { DeskIcon } from "../../../../_components/desk-icon";
import { Notifications } from "../../../../_components/notifications";
import { useIsReady } from "../../../../_lib/use-is-ready";
import list from "../../_components/class-list.module.css";
import { isStillIn } from "../../_lib/focus";
import { useStudents } from "../_lib/use-students";
import { NameBox } from "./name-box";
import styles from "./students.module.css";

const texts = teacherTexts.students;

type Props = {
  classId: number;
  students: Student[];
  published: Published;
};

export function Students({ classId, students: atFirst, published }: Props) {
  const { students, hasChanged, add, rename, remove } = useStudents(classId, atFirst);
  const title = useRef<HTMLHeadingElement>(null);
  const isOutdated = published === "old" || (published !== null && hasChanged);
  const namesBut = (id?: string) =>
    students.filter((student) => student.id !== id).map(({ name }) => name);

  async function removeAndMoveOn(id: string, button: Element) {
    const isGone = await remove(id);
    // The button goes too. From the title, the undo is the next stop for the keyboard.
    if (isGone && isStillIn(button)) title.current?.focus({ preventScroll: true });
  }

  return (
    <main className={list.page}>
      <div className={list.title}>
        <h2 ref={title} tabIndex={-1}>
          {teacherTexts.studentsTab}
        </h2>
        <span>{students.length}</span>
      </div>
      {/* Spread out, so each undo can be reached when several are removed. */}
      <Notifications expand />
      <p role="status" className={styles.outdated}>
        {isOutdated && texts.outdated}
      </p>
      {students.length === 0 ? (
        <p>{teacherTexts.noStudents}</p>
      ) : (
        <ul role="list" aria-label={teacherTexts.studentsTab} className={list.list}>
          {students.map(({ id, name }) => (
            <Row
              key={id}
              name={name}
              others={namesBut(id)}
              rename={(newName) => rename(id, newName)}
              remove={(button) => void removeAndMoveOn(id, button)}
            />
          ))}
        </ul>
      )}
      <NameBox label={texts.add} others={namesBut()} submit={texts.addButton} save={add} />
      <p className={list.help}>{texts.protectedName}</p>
    </main>
  );
}

type RowProps = {
  name: string;
  others: string[];
  rename: (name: string) => Promise<string | null>;
  remove: (button: Element) => void;
};

/** A student, whose name can be changed where it stands. */
function Row({ name, others, rename, remove }: RowProps) {
  const [isOpen, setOpen] = useState(false);
  const isReady = useIsReady();
  const opener = useRef<HTMLButtonElement>(null);

  function close(isStillHere = true) {
    flushSync(() => setOpen(false));
    if (isStillHere) opener.current?.focus();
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
          onCancel={() => close()}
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
        className={list.icon}
        disabled={!isReady}
        aria-label={texts.rename(name)}
        title={texts.rename(name)}
        onClick={() => setOpen(true)}
      >
        <DeskIcon name="rename" />
      </button>
      <button
        type="button"
        className={list.icon}
        disabled={!isReady}
        aria-label={texts.remove(name)}
        title={texts.remove(name)}
        onClick={({ currentTarget }) => remove(currentTarget)}
      >
        <DeskIcon name="remove" />
      </button>
    </li>
  );
}

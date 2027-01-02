import { teacherTexts } from "../../../../../texts/teacher";
import styles from "./answer.module.css";

/** Something wasn't saved, and the teacher can try again. */
export function SaveFailed({ text, onSaveAgain }: { text: string; onSaveAgain: () => void }) {
  return (
    <div className={styles.failed} role="alert">
      <p>{text}</p>
      <button className="press small" onClick={onSaveAgain}>
        {teacherTexts.retry}
      </button>
    </div>
  );
}

import { teacherTexts } from "../../../../../../texts/teacher";
import { DeskIcon } from "../../../../_components/desk-icon";
import { classAddress, SHOW_PICTURE, showAddress } from "../../../../_lib/addresses";
import list from "../../_components/class-list.module.css";
import styles from "./shows.module.css";

const texts = teacherTexts.shows;

/** The shows, of which there is one so far. Each opens in a tab of its own, without the class menu. */
export function Shows({ classId, isReady }: { classId: number; isReady: boolean }) {
  return (
    <main className={list.page}>
      <div className={list.title}>
        <h2>{teacherTexts.showsTab}</h2>
      </div>
      <p className={list.help}>{texts.help}</p>
      <article className={styles.show}>
        <img className={styles.picture} src={SHOW_PICTURE} alt="" width={960} height={540} />
        <small className={styles.map}>{texts.map}</small>
        <div className={styles.text}>
          <h3>{texts.parachute.name}</h3>
          <p>{texts.parachute.about}</p>
          {isReady ? (
            <a
              className={`press ${styles.open}`}
              href={showAddress(classId)}
              target="_blank"
              rel="noopener"
            >
              <DeskIcon name="shows" />
              {texts.open}
            </a>
          ) : (
            <>
              <p className={styles.notReady}>{texts.notReady}</p>
              <a className="press workspace-action secondary" href={classAddress(classId)}>
                {texts.toPlan}
              </a>
            </>
          )}
        </div>
      </article>
    </main>
  );
}

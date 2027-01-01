import { encode } from "uqr";
import { teacherTexts } from "../../../../../texts/teacher";
import { DeskIcon } from "../../../_components/desk-icon";
import { spacedCode } from "../_lib/spaced-code";
import styles from "./big-code.module.css";
import { openAtOnce } from "../../../_lib/open-at-once";

const texts = teacherTexts.share;

type Props = { address: string; code: string; onClose: () => void };

/** Fills the whole screen, because the class is watching and the planner must not be seen. */
export function BigCode({ address, code, onClose }: Props) {
  const link = `${address}/plan/${code}`;
  return (
    <dialog ref={openAtOnce} className={styles.view} aria-label={texts.view} onClose={onClose}>
      <QrCode text={link} />
      <div className={styles.words}>
        <p className={styles.link}>
          {link.slice(0, -code.length).replace(/^https?:\/\//, "")}
          {/* If the link needs two lines, the code stays in one piece. */}
          <wbr />
          {code}
        </p>
        <p className={styles.code}>{spacedCode(code)}</p>
      </div>
      <form method="dialog">
        <button className={styles.close} aria-label={texts.close}>
          <DeskIcon name="close" />
        </button>
      </form>
    </dialog>
  );
}

/** Drawn here in the page, so the link is never sent to another website. */
function QrCode({ text }: { text: string }) {
  // Phones need an empty edge that is four squares wide. "M" can still be read with a few faults.
  const { data } = encode(text, { ecc: "M", border: 4 });
  const squares = data.flatMap((row, y) =>
    row.map((isDark, x) => (isDark ? `M${x} ${y}h1v1h-1z` : "")),
  );
  return (
    <svg
      role="img"
      aria-label={texts.picture}
      className={styles.picture}
      viewBox={`0 0 ${data.length} ${data.length}`}
      shapeRendering="crispEdges"
    >
      <rect width="100%" height="100%" fill="#fff" />
      <path d={squares.join("")} fill="#000" />
    </svg>
  );
}

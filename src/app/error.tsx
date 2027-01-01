"use client";

import { texts } from "../texts";
import { Room } from "./_components/room";

/** Shown when the server can't be reached. The link loads the same page again, also after an update. */
export default function Failed() {
  return (
    <Room title={texts.failed.title}>
      <p>{texts.failed.text}</p>
      <a className="press" href="">
        {texts.failed.back}
      </a>
    </Room>
  );
}

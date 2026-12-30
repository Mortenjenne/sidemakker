import { texts } from "../texts";
import { Room } from "./room";

export default function NotFound() {
  return (
    <Room title={texts.notFound.title}>
      <p>{texts.notFound.text}</p>
      <a className="way-back" href="/">
        {texts.notFound.back}
      </a>
    </Room>
  );
}

import { texts } from "../texts";
import { Room } from "./_components/room";

export default function NotFound() {
  return (
    <Room title={texts.notFound.title}>
      <p>{texts.notFound.text}</p>
      <a className="press" href="/">
        {texts.notFound.back}
      </a>
    </Room>
  );
}

import { texts } from "../texts";
import { CodeForm } from "./code-form";
import { Room } from "./room";

export default function StartPage() {
  return (
    <Room title={texts.start.title}>
      <CodeForm />
    </Room>
  );
}

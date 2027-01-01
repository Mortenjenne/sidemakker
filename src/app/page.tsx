import { texts } from "../texts";
import { CodeForm } from "./_components/code-form";
import { Room } from "./_components/room";

export default function StartPage() {
  return (
    <Room title={texts.start.title}>
      <CodeForm />
    </Room>
  );
}

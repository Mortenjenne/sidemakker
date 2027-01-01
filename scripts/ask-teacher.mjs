// The questions that the command asks a person: the email, the password and a code from the phone.
import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";
import { renderUnicodeCompact } from "uqr";
import { readEmail } from "../src/server/email.ts";
import { problemWith } from "../src/server/password.ts";
import { addressOf, lockKey, newKey, SHOWN_FOR, stepOf } from "../src/server/phone.ts";

/** An hour to each side. Only used to tell a wrong clock from a wrong code. */
const FAR = 120;
/** Someone who types slowly can be a few codes behind. That says nothing about the clock. */
const SLOW = 3;

/**
 * Asks for what is missing, without showing the password. `find` tells what there is already for an
 * email. Gives null for a password or a phone that should stay as it is.
 */
export async function ask({ input, output, find }) {
  const talk = conversation(input, output);
  try {
    const email = readEmail(await talk.question("Email: "));
    if (!email) throw new Error("The email can't be right");
    const known = await find(email);
    talk.say(known ? "This account is there already." : "This will be a new account.");
    const password = await askPassword(talk, known);
    const keeps = known?.hasPhone && !(await wantsNewPhone(talk));
    const phone = keeps ? null : await connectPhone(talk, email);
    return { email, password, phone };
  } finally {
    talk.close();
  }
}

function conversation(input, output) {
  let isHidden = false;
  const screen = new Writable({
    write: (shown, _encoding, done) => {
      if (!isHidden) output.write(shown);
      done();
    },
  });
  const typed = createInterface({
    input,
    output: screen,
    terminal: true,
    // Or the arrow up would bring the password back at the next question, where it can be seen.
    historySize: 0,
  });
  const stop = new AbortController();
  typed.on("SIGINT", () => stop.abort(new Error("It was stopped")));
  const question = (text) => typed.question(text, { signal: stop.signal });
  return {
    question,
    say: (text) => output.write(`${text}\n`),
    close: () => typed.close(),
    async hidden(text) {
      output.write(text);
      isHidden = true;
      const answer = await question("");
      isHidden = false;
      output.write("\n");
      return answer;
    },
  };
}

async function askPassword(talk, known) {
  const password = await talk.hidden(
    known
      ? "New password, or just Enter to keep the old one (it isn't shown): "
      : "Password, for example five random words (it isn't shown): ",
  );
  if (known && password === "") return null;
  const problem = problemWith(password);
  if (problem) throw new Error(problem);
  if (password !== (await talk.hidden("The same once more: "))) {
    throw new Error("The passwords are not the same");
  }
  return password;
}

const wantsNewPhone = async (talk) =>
  /^y(es)?$/i.test(
    (await talk.question("Connect another phone? The old one stops working. (y/n) ")).trim(),
  );

/** Shows the key to the phone, and only goes on when a code proves that it has it. */
async function connectPhone(talk, email) {
  const key = newKey();
  const locked = lockKey(key, process.env.PHONE_PASSWORD);
  talk.say("\nScan this with an authenticator app, such as Apple's Passwords:\n");
  talk.say(drawing(addressOf(key, email)));
  talk.say(`\nOr type this key in the app: ${key.replace(/.{4}(?=.)/g, "$& ")}\n`);
  for (;;) {
    const code = (await talk.question("The six digits that the app shows: ")).replace(/\s/g, "");
    const now = Date.now();
    const step = stepOf(key, code, now);
    // The code is used now, so it can't be used again to log in.
    if (step !== null) return { locked, step };
    const far = stepOf(key, code, now, FAR);
    const apart = far === null ? 0 : far - Math.floor(now / SHOWN_FOR);
    if (Math.abs(apart) > SLOW) throw new Error(aboutClocks(apart * SHOWN_FOR));
    talk.say(
      "That isn't the right code. Wait for the next one, and try again. " +
        `The clock here says ${new Date(now).toTimeString().slice(0, 8)} (${timeZone()}). ` +
        "If the phone's is different, set both to the right time first.",
    );
  }
}

const timeZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;

function aboutClocks(apart) {
  const minutes = Math.round(Math.abs(apart) / 60_000);
  return (
    `The clock here is about ${minutes} min ${apart > 0 ? "behind" : "ahead of"} the phone's. ` +
    "Set both to the right time, or no code will work"
  );
}

/** White on black, whatever colours the window has, or a phone may not be able to read it. */
const drawing = (address) =>
  renderUnicodeCompact(address, { border: 2 })
    .split("\n")
    .map((line) => `\x1b[97;40m${line}\x1b[0m`)
    .join("\n");

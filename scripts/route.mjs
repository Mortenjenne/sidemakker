// What `pnpm workon` and `pnpm deliver` share.
import { execFileSync } from "node:child_process";

/** A reason to stop that people can do something about. */
class Stopped extends Error {}
export function stop(why) {
  throw new Stopped(why);
}

/** Runs git and gh in a folder. Both give what they wrote, and throw when they fail. */
export function commandsIn(cwd) {
  const run =
    (command) =>
    (...args) => {
      try {
        const options = { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] };
        return execFileSync(command, args, options).trim();
      } catch (error) {
        const why = error.stderr?.trim() || error.message;
        throw new Stopped(`"${command} ${args.slice(0, 2).join(" ")}" failed: ${why}`);
      }
    };
  return { git: run("git"), gh: run("gh"), say: (text) => console.log(text) };
}

/** What isn't committed would be left out, or follow along to another branch. */
export function stopOnUnsavedWork(git) {
  if (git("status", "--porcelain")) stop("There is unsaved work here. Commit it first.");
}

/** Nothing else starts or is merged before a red night is fixed. */
export function stopOnRedNight(gh) {
  const list = ["--label", "red-night", "--state", "open", "--json", "number"];
  const [red] = JSON.parse(gh("issue", "list", ...list));
  if (red) stop(`Last night was red. Fix ${red.number} first.`);
}

export async function runAsCommand(work) {
  try {
    await work();
  } catch (error) {
    if (!(error instanceof Stopped)) throw error;
    console.error(error.message);
    process.exit(1);
  }
}

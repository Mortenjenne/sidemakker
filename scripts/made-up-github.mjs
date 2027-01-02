// For the tests of `pnpm workon` and `pnpm deliver`: real git in a temporary folder, and a made-up GitHub.
import { cpSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { commandsIn } from "./route.mjs";

// While committing, git tells everything it starts which project and author it is about. Without this
// the tests, which also run before a commit, would work on the real project instead of their own.
for (const name of Object.keys(process.env)) if (name.startsWith("GIT_")) delete process.env[name];

const NOBODY = "1+nobody@users.noreply.github.com";

const inTemporary = (name) => mkdtempSync(join(tmpdir(), `sidemakker-${name}-`));
const remove = (folder) => rmSync(folder, { recursive: true, force: true, maxRetries: 5 });

/** Made once and then copied, because git is slow to start on Windows. */
const original = inTemporary("original");
process.on("exit", () => remove(original));
{
  const { git } = commandsIn(original);
  git("init", "--quiet", "--bare", "--initial-branch=main", "origin.git");
  git("clone", "--quiet", "origin.git", "mine");
  const mine = commandsIn(join(original, "mine"));
  for (const [name, value] of Object.entries({
    "user.name": "Nobody",
    "user.email": NOBODY,
    "core.autocrlf": "false",
    "commit.gpgsign": "false",
    "remote.origin.url": "../origin.git",
  }))
    mine.git("config", name, value);
  mine.git("commit", "--quiet", "--allow-empty", "--message", "First");
  mine.git("push", "--quiet", "--set-upstream", "origin", "main");
}

export function madeUpProject(t) {
  const folder = inTemporary("route");
  t.after(() => remove(folder));
  cpSync(original, folder, { recursive: true });
  const mine = join(folder, "mine");
  const { git } = commandsIn(mine);

  /** Saves a file as a commit on the branch we are on, and gives the commit. */
  const commit = (file, text = file) => {
    writeFileSync(join(mine, file), `${text}\n`);
    git("add", file);
    git("commit", "--quiet", "--message", `Change ${file}`);
    return git("rev-parse", "HEAD");
  };
  /** Someone else gets something into main. */
  const moveMain = (file, text) => {
    const before = git("branch", "--show-current");
    git("switch", "--quiet", "--detach", "origin/main");
    commit(file, text);
    git("push", "--quiet", "origin", "HEAD:main");
    git("switch", "--quiet", before);
  };
  const hub = {
    redNight: false,
    issue: { state: "OPEN", title: "See my seat", labels: [] },
    blockers: [],
    openIssues: [],
    gate: "success",
    gateFrom: 15368,
    pulls: [],
    merged: [],
    email: NOBODY,
    whileWaiting: () => {},
  };
  const said = [];
  const moved = [];
  /** Only a red night is asked for by its label. */
  const listIssues = (args) => {
    if (!args.includes("--label")) return hub.openIssues;
    return hub.redNight ? [{ number: 99 }] : [];
  };
  const gh = (...args) => {
    const [what, does] = args;
    const option = (name) => args[args.indexOf(name) + 1];
    if (what === "issue" && does === "list") return JSON.stringify(listIssues(args));
    if (what === "issue") return JSON.stringify(hub.issue);
    if (what === "api" && does.endsWith("/blocked_by")) return JSON.stringify(hub.blockers);
    if (what === "api" && does.includes("/pulls?head={owner}:")) {
      const newest = hub.pulls.at(-1);
      const branch = decodeURIComponent(/owner}:([^&]+)/.exec(does)[1]);
      if (newest?.state === "open") newest.head.sha = git("rev-parse", `origin/${branch}`);
      return JSON.stringify(newest ? [newest] : []);
    }
    if (what === "api" && does.includes("/check-runs?")) {
      hub.whileWaiting();
      const run = { app: { id: hub.gateFrom }, status: "completed", html_url: "the gate" };
      const runs = [hub.gate].flat().map((conclusion, id) => ({ ...run, id, conclusion }));
      return JSON.stringify({ check_runs: runs });
    }
    if (what === "pr") return changePull(does, option, args.includes("--label"));
    throw new Error(`Nobody made up an answer to: gh ${args.join(" ")}`);
  };
  const changePull = (does, option, hasLabel) => {
    if (does === "create") {
      hub.pulls.push({
        number: hub.pulls.length + 1,
        html_url: "the pull",
        state: "open",
        merged_at: null,
        draft: false,
        head: {},
        base: { ref: "main" },
        labels: hasLabel ? [{ name: option("--label") }] : [],
        title: option("--title"),
        body: option("--body"),
      });
      return "the pull";
    }
    if (does === "edit") {
      Object.assign(hub.pulls.at(-1), { title: option("--title"), body: option("--body") });
      return "";
    }
    if (does === "merge") {
      const head = option("--match-head-commit");
      git("fetch", "--quiet", "origin");
      const tree = git("rev-parse", `${head}^{tree}`);
      const author = ["-c", `user.email=${hub.email}`];
      const made = git(
        ...author,
        "commit-tree",
        tree,
        "-p",
        "origin/main",
        "-m",
        option("--subject"),
      );
      git("push", "--quiet", "origin", `${made}:main`);
      Object.assign(hub.pulls.at(-1), { state: "closed", merged_at: "now", head: { sha: head } });
      hub.merged.push(head);
      return "";
    }
    throw new Error(`Nobody made up an answer to: gh pr ${does}`);
  };
  const tools = {
    git,
    gh,
    say: (text) => said.push(text),
    privateWords: ["hemmelig skole"],
    sleep: async () => {},
    cardsNow: () => hub.cards ?? [],
    move: (ticket, column) => moved.push(`${ticket} ${column}`),
  };
  return { tools, git, hub, said, moved, commit, moveMain };
}

export const text = "## What changes and why\n\nYou can see your seat.";

/** A ticket with one commit that has been reviewed. */
export function builtTicket(t, deliver) {
  const project = madeUpProject(t);
  project.git("switch", "--quiet", "--create", "ticket-26");
  const reviewed = project.commit("seat");
  const send = (more) => deliver({ reviewed, text, ...more }, project.tools);
  /** What the user does on GitHub. An agent never does it. */
  const userMerges = () => {
    const { number, title, head } = project.hub.pulls.at(-1);
    const words = ["--match-head-commit", head.sha, "--subject", `${title} (#${number})`];
    project.tools.gh("pr", "merge", String(number), ...words);
  };
  return { ...project, reviewed, send, userMerges };
}
